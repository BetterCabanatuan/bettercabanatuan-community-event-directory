import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { RateLimitHeadersFilter } from "./common/rate-limit.filter";
import { isTrustProxyEnabled, trustProxyHops } from "./common/trust-proxy";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const hops = trustProxyHops();
  app.set("trust proxy", hops > 0 ? hops : isTrustProxyEnabled());
  app.setGlobalPrefix("api");
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(",").map((origin) => origin.trim()) ?? [
      "http://localhost:5173",
    ],
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    })
  );
  app.useGlobalFilters(new RateLimitHeadersFilter());

  const port = Number(process.env.PORT ?? 4000);
  const host = process.env.HOST ?? "0.0.0.0";
  await app.listen(port, host);
  console.log(
    `BetterCabanatuan Events API running on http://${host}:${port}/api`
  );
}

bootstrap();
