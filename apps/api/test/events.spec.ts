import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/prisma/prisma.service";
import { createTestApp, resetRateLimits, sampleSubmission } from "./helpers";

describe("Public events API", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    resetRateLimits(app);
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.TRUST_CLOUDFLARE;
    delete process.env.TRUST_PROXY_HOPS;
    process.env.NODE_ENV = "test";
  });

  it("saves community submissions as PENDING", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/events")
      .set("CF-Connecting-IP", "203.0.113.10")
      .send(sampleSubmission())
      .expect(201);

    expect(response.body.status).toBe("PENDING");

    const stored = await prisma.event.findUnique({
      where: { id: response.body.id },
    });
    expect(stored?.status).toBe("PENDING");
  });

  it("hides PENDING and REJECTED events from public feeds, search, and detail", async () => {
    const pending = await prisma.event.create({
      data: {
        slug: "pending-secret-clinic",
        title: "Pending secret clinic",
        description: "Should never appear on the public directory.",
        category: "HEALTH_SERVICES",
        organizerName: "Hidden Organizer",
        venue: "Hidden Venue",
        startAt: new Date(Date.now() + 86400000),
        status: "PENDING",
        barangayId: 1,
      },
    });
    const rejected = await prisma.event.create({
      data: {
        slug: "rejected-secret-fiesta",
        title: "Rejected secret fiesta",
        description: "Should never appear on the public directory.",
        category: "FIESTA_CULTURE",
        organizerName: "Hidden Organizer",
        venue: "Hidden Venue",
        startAt: new Date(Date.now() + 86400000),
        status: "REJECTED",
        barangayId: 1,
      },
    });
    const published = await prisma.event.create({
      data: {
        slug: "published-open-fair",
        title: "Published open fair",
        description: "Visible community listing for residents.",
        category: "LIVELIHOOD_CIVIC",
        organizerName: "City PESO",
        venue: "Freedom Park",
        startAt: new Date(Date.now() + 86400000),
        status: "PUBLISHED",
        isCityWide: true,
        barangayId: 1,
      },
    });

    const list = await request(app.getHttpServer()).get("/api/events").expect(200);
    const slugs = list.body.map((event: { slug: string }) => event.slug);
    expect(slugs).toContain(published.slug);
    expect(slugs).not.toContain(pending.slug);
    expect(slugs).not.toContain(rejected.slug);

    const search = await request(app.getHttpServer())
      .get("/api/events")
      .query({ search: "secret" })
      .expect(200);
    expect(search.body).toEqual([]);

    const filtered = await request(app.getHttpServer())
      .get("/api/events")
      .query({ barangay: "sumacab-este", category: "HEALTH_SERVICES" })
      .expect(200);
    expect(
      filtered.body.every((event: { status: string }) => event.status === "PUBLISHED")
    ).toBe(true);

    await request(app.getHttpServer())
      .get(`/api/events/${pending.slug}`)
      .expect(404);
    await request(app.getHttpServer())
      .get(`/api/events/${rejected.slug}`)
      .expect(404);
    await request(app.getHttpServer())
      .get(`/api/events/${published.slug}`)
      .expect(200);

    const barangay = await request(app.getHttpServer())
      .get("/api/barangays/sumacab-este")
      .expect(200);
    const barangaySlugs = [
      ...barangay.body.events,
      ...barangay.body.cityWideEvents,
    ].map((event: { slug: string }) => event.slug);
    expect(barangaySlugs).not.toContain(pending.slug);
    expect(barangaySlugs).not.toContain(rejected.slug);
  });

  it("rejects javascript: poster and source URLs", async () => {
    await request(app.getHttpServer())
      .post("/api/events")
      .send(
        sampleSubmission({
          title: "Unsafe poster event",
          posterUrl: "javascript:alert(1)",
        })
      )
      .expect(400);

    await request(app.getHttpServer())
      .post("/api/events")
      .send(
        sampleSubmission({
          title: "Unsafe source event",
          sourceUrl: "javascript:alert(1)",
        })
      )
      .expect(400);
  });

  it("exposes the Turnstile site key at runtime", async () => {
    process.env.TURNSTILE_SITE_KEY = "runtime-site-key";
    const response = await request(app.getHttpServer())
      .get("/api/config")
      .expect(200);
    expect(response.body.turnstileSiteKey).toBe("runtime-site-key");
    delete process.env.TURNSTILE_SITE_KEY;
  });

  it("ignores spoofed CF-Connecting-IP headers when Cloudflare trust is off", async () => {
    for (let i = 0; i < 3; i += 1) {
      await request(app.getHttpServer())
        .post("/api/events")
        .set("CF-Connecting-IP", `198.51.100.${30 + i}`)
        .send(sampleSubmission({ title: `Spoofed submit ${i + 40}` }))
        .expect(201);
    }

    await request(app.getHttpServer())
      .post("/api/events")
      .set("CF-Connecting-IP", "203.0.113.200")
      .send(sampleSubmission({ title: "Spoofed overflow submit" }))
      .expect(429);
  });

  it("rate limits public submissions and honors CF-Connecting-IP", async () => {
    process.env.TRUST_CLOUDFLARE = "true";
    const ip = "198.51.100.20";
    for (let i = 0; i < 3; i += 1) {
      await request(app.getHttpServer())
        .post("/api/events")
        .set("CF-Connecting-IP", ip)
        .send(sampleSubmission({ title: `Rate limited event ${i + 10}` }))
        .expect(201);
    }

    const blocked = await request(app.getHttpServer())
      .post("/api/events")
      .set("CF-Connecting-IP", ip)
      .send(sampleSubmission({ title: "Rate limited event overflow" }))
      .expect(429);

    expect(blocked.headers["retry-after"]).toBeDefined();
    expect(blocked.body.statusCode).toBe(429);

    await request(app.getHttpServer())
      .post("/api/events")
      .set("CF-Connecting-IP", "198.51.100.21")
      .send(sampleSubmission({ title: "Different visitor event" }))
      .expect(201);
  });

  it("uses the first X-Forwarded-For hop when Cloudflare headers are absent", async () => {
    process.env.TRUST_PROXY_HOPS = "1";
    const forwarded = "203.0.113.77, 10.0.0.1";
    for (let i = 0; i < 3; i += 1) {
      await request(app.getHttpServer())
        .post("/api/events")
        .set("X-Forwarded-For", forwarded)
        .send(sampleSubmission({ title: `Forwarded event ${i + 20}` }))
        .expect(201);
    }

    await request(app.getHttpServer())
      .post("/api/events")
      .set("X-Forwarded-For", forwarded)
      .send(sampleSubmission({ title: "Forwarded overflow event" }))
      .expect(429);
  });
});
