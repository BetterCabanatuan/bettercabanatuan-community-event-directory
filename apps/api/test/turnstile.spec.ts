import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { createTestApp, resetRateLimits, sampleSubmission } from "./helpers";

describe("Turnstile verification", () => {
  let app: NestExpressApplication;
  const originalFetch = global.fetch;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    global.fetch = originalFetch;
    await app.close();
  });

  beforeEach(() => {
    resetRateLimits(app);
    process.env.NODE_ENV = "test";
    delete process.env.TURNSTILE_SECRET_KEY;
    global.fetch = originalFetch;
  });

  it("skips Turnstile in test when the secret key is absent", async () => {
    await request(app.getHttpServer())
      .post("/api/events")
      .set("CF-Connecting-IP", "203.0.113.30")
      .send(sampleSubmission({ title: "Dev mode submission" }))
      .expect(201);
  });

  it("requires a token and verifies it with Cloudflare when the secret is set", async () => {
    process.env.TURNSTILE_SECRET_KEY = "turnstile-secret";

    await request(app.getHttpServer())
      .post("/api/events")
      .set("CF-Connecting-IP", "203.0.113.31")
      .send(sampleSubmission({ title: "Missing token event" }))
      .expect(400);

    global.fetch = jest.fn().mockResolvedValue({
      json: async () => ({ success: false, "error-codes": ["invalid-input-response"] }),
    }) as unknown as typeof fetch;

    await request(app.getHttpServer())
      .post("/api/events")
      .set("CF-Connecting-IP", "203.0.113.32")
      .send(
        sampleSubmission({
          title: "Invalid token event",
          turnstileToken: "bad-token",
        })
      )
      .expect(400);

    global.fetch = jest.fn().mockResolvedValue({
      json: async () => ({ success: true }),
    }) as unknown as typeof fetch;

    const accepted = await request(app.getHttpServer())
      .post("/api/events")
      .set("CF-Connecting-IP", "203.0.113.33")
      .send(
        sampleSubmission({
          title: "Verified token event",
          turnstileToken: "good-token",
        })
      )
      .expect(201);

    expect(accepted.body.status).toBe("PENDING");
    expect(global.fetch).toHaveBeenCalledWith(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("fails closed in production when Turnstile is not configured", async () => {
    process.env.NODE_ENV = "production";
    delete process.env.TURNSTILE_SECRET_KEY;

    await request(app.getHttpServer())
      .post("/api/events")
      .set("CF-Connecting-IP", "203.0.113.34")
      .send(sampleSubmission({ title: "Production without turnstile" }))
      .expect(503);
  });
});
