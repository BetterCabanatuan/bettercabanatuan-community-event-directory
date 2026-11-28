import { Controller, Get, Module } from "@nestjs/common";
import { BarangaysModule } from "./barangays/barangays.module";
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

@Module({
  imports: [PrismaModule, BarangaysModule, EventsModule],
  controllers: [HealthController],
})
export class AppModule {}
