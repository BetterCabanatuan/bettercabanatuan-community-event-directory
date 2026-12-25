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

@Module({
  imports: [CommonModule, PrismaModule, BarangaysModule, EventsModule, AdminModule],
  controllers: [HealthController],
})
export class AppModule {}
