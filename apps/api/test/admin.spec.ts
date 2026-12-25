import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/prisma/prisma.service";
import { createTestApp, resetRateLimits } from "./helpers";

describe("Admin moderation API", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const adminSecret = "test-admin-secret";

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    resetRateLimits(app);
    process.env.ADMIN_SECRET = adminSecret;
    delete process.env.ADMIN_TOKEN;
    delete process.env.TRUST_CLOUDFLARE;
    delete process.env.TRUST_PROXY_HOPS;
    await prisma.event.deleteMany();
  });

  async function createPending(slug: string) {
    return prisma.event.create({
      data: {
        slug,
        title: `Pending ${slug}`,
        description: "Needs moderation before it can appear publicly.",
        category: "ADVISORY",
        organizerName: "Community desk",
        venue: "Barangay hall",
        startAt: new Date(Date.now() + 86400000),
        status: "PENDING",
        barangayId: 1,
      },
    });
  }

  it("fails closed when the admin secret is not configured", async () => {
    delete process.env.ADMIN_SECRET;
    delete process.env.ADMIN_TOKEN;

    await request(app.getHttpServer())
      .post("/api/admin/session")
      .send({ secret: "anything" })
      .expect(503);

    await request(app.getHttpServer()).get("/api/admin/events").expect(503);
  });

  it("rejects missing or incorrect admin credentials", async () => {
    await request(app.getHttpServer()).get("/api/admin/events").expect(401);

    await request(app.getHttpServer())
      .post("/api/admin/session")
      .send({ secret: "wrong-secret" })
      .expect(401);

    await request(app.getHttpServer())
      .get("/api/admin/events")
      .set("Authorization", "Bearer wrong-secret")
      .expect(401);
  });

  it("unlocks with the admin secret and lists submissions by status", async () => {
    const pending = await createPending("needs-review");
    await prisma.event.create({
      data: {
        slug: "already-live",
        title: "Already live",
        description: "This listing is already public.",
        category: "ADVISORY",
        organizerName: "Community desk",
        venue: "Barangay hall",
        startAt: new Date(Date.now() + 86400000),
        status: "PUBLISHED",
        barangayId: 1,
      },
    });

    await request(app.getHttpServer())
      .post("/api/admin/session")
      .send({ secret: adminSecret })
      .expect(201);

    const pendingList = await request(app.getHttpServer())
      .get("/api/admin/events")
      .query({ status: "PENDING" })
      .set("Authorization", `Bearer ${adminSecret}`)
      .expect(200);
    expect(pendingList.body).toHaveLength(1);
    expect(pendingList.body[0].id).toBe(pending.id);

    const all = await request(app.getHttpServer())
      .get("/api/admin/events")
      .query({ status: "all" })
      .set("X-Admin-Secret", adminSecret)
      .expect(200);
    expect(all.body).toHaveLength(2);
  });

  it("approves, rejects, and deletes submissions", async () => {
    const toApprove = await createPending("approve-me");
    const toReject = await createPending("reject-me");
    const toDelete = await createPending("delete-me");

    const approved = await request(app.getHttpServer())
      .post(`/api/admin/events/${toApprove.id}/approve`)
      .set("Authorization", `Bearer ${adminSecret}`)
      .expect(201);
    expect(approved.body.status).toBe("PUBLISHED");

    await request(app.getHttpServer())
      .get(`/api/events/${toApprove.slug}`)
      .expect(200);

    const rejected = await request(app.getHttpServer())
      .post(`/api/admin/events/${toReject.id}/reject`)
      .set("Authorization", `Bearer ${adminSecret}`)
      .expect(201);
    expect(rejected.body.status).toBe("REJECTED");

    await request(app.getHttpServer())
      .get(`/api/events/${toReject.slug}`)
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/admin/events/${toDelete.id}`)
      .set("Authorization", `Bearer ${adminSecret}`)
      .expect(200);

    const gone = await prisma.event.findUnique({ where: { id: toDelete.id } });
    expect(gone).toBeNull();
  });

  it("rate limits failed admin endpoint auth attempts", async () => {
    process.env.TRUST_CLOUDFLARE = "true";
    const ip = "192.0.2.55";
    for (let i = 0; i < 3; i += 1) {
      await request(app.getHttpServer())
        .get("/api/admin/events")
        .set("CF-Connecting-IP", ip)
        .set("Authorization", "Bearer wrong-secret")
        .expect(401);
    }

    await request(app.getHttpServer())
      .get("/api/admin/events")
      .set("CF-Connecting-IP", ip)
      .set("Authorization", "Bearer wrong-secret")
      .expect(429);
  });

  it("rate limits admin login attempts", async () => {
    process.env.TRUST_CLOUDFLARE = "true";
    const ip = "192.0.2.44";
    for (let i = 0; i < 3; i += 1) {
      await request(app.getHttpServer())
        .post("/api/admin/session")
        .set("CF-Connecting-IP", ip)
        .send({ secret: "wrong-secret" })
        .expect(401);
    }

    const blocked = await request(app.getHttpServer())
      .post("/api/admin/session")
      .set("CF-Connecting-IP", ip)
      .send({ secret: adminSecret })
      .expect(429);
    expect(blocked.body.statusCode).toBe(429);
  });
});
