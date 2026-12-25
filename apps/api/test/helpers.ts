import { ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { AppModule } from "../src/app.module";
import { RateLimitHeadersFilter } from "../src/common/rate-limit.filter";
import { RateLimitService } from "../src/common/rate-limit.service";
import { isTrustProxyEnabled, trustProxyHops } from "../src/common/trust-proxy";
import { PrismaService } from "../src/prisma/prisma.service";

const apiRoot = path.resolve(__dirname, "..");
const testDbPath = path.join(apiRoot, "prisma", "test.db");

export async function createTestApp(): Promise<NestExpressApplication> {
  process.env.DATABASE_URL = "file:./test.db";

  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
  const journal = `${testDbPath}-journal`;
  if (fs.existsSync(journal)) fs.unlinkSync(journal);

  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    cwd: apiRoot,
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "pipe",
  });

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication<NestExpressApplication>();
  const hops = trustProxyHops();
  app.set("trust proxy", hops > 0 ? hops : isTrustProxyEnabled());
  app.setGlobalPrefix("api");
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    })
  );
  app.useGlobalFilters(new RateLimitHeadersFilter());
  await app.init();

  const prisma = app.get(PrismaService);
  await prisma.barangay.create({
    data: {
      slug: "sumacab-este",
      name: "Sumacab Este",
      isPoblacion: false,
    },
  });

  return app;
}

export function sampleSubmission(overrides: Record<string, unknown> = {}) {
  return {
    title: "Barangay medical mission",
    description: "Free blood pressure checks and maintenance medicines.",
    category: "HEALTH_SERVICES",
    organizerName: "Barangay Council of Sumacab Este",
    organizerType: "BARANGAY_LGU",
    barangaySlug: "sumacab-este",
    venue: "Sumacab Este Covered Court",
    startAt: new Date(Date.now() + 86400000).toISOString(),
    isFree: true,
    ...overrides,
  };
}

export function resetRateLimits(app: NestExpressApplication) {
  app.get(RateLimitService).reset();
}
