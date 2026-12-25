import { Controller, Get, Module } from "@nestjs/common";
import { AdminModule } from "./admin/admin.module";
import { BarangaysModule } from "./barangays/barangays.module";
import { CommonModule } from "./common/common.module";
import { EventsModule } from "./events/events.module";
import { PrismaModule } from "./prisma/prisma.module";

@Controller("health")
class HealthController {
  @Get()
  check() {
    return {
      status: "ok",
      service: "bettercabanatuan-events-api",
      timestamp: new Date().toISOString(),
    };
  }
}

@Controller("config")
class ConfigController {
  @Get()
  getPublicConfig() {
    const turnstileSiteKey =
      process.env.TURNSTILE_SITE_KEY?.trim() ||
      process.env.VITE_TURNSTILE_SITE_KEY?.trim() ||
      null;
    return { turnstileSiteKey };
  }
}

@Module({
  imports: [CommonModule, PrismaModule, BarangaysModule, EventsModule, AdminModule],
  controllers: [HealthController, ConfigController],
})
export class AppModule {}
