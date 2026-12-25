import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { getClientIp } from "../common/client-ip";
import { RateLimitService, readPositiveInt } from "../common/rate-limit.service";
import { timingSafeEqualString } from "../common/timing-safe";
import { AdminAuthGuard } from "./admin-auth.guard";
import { getConfiguredAdminSecret } from "./admin-secret";
import { AdminService } from "./admin.service";
import { AdminSessionDto } from "./dto/admin-session.dto";

@Controller("admin")
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly rateLimit: RateLimitService
  ) {}

  @Post("session")
  createSession(@Body() dto: AdminSessionDto, @Req() req: Request) {
    const ip = getClientIp(req);
    this.rateLimit.consume({
      key: `admin-auth:${ip}`,
      limit: readPositiveInt("RATE_LIMIT_ADMIN_MAX", 10),
      windowMs: readPositiveInt("RATE_LIMIT_ADMIN_WINDOW_MS", 15 * 60 * 1000),
    });

    const configured = getConfiguredAdminSecret();
    if (!configured) {
      throw new ServiceUnavailableException(
        "Admin access is not configured on this server."
      );
    }

    if (!timingSafeEqualString(dto.secret, configured)) {
      throw new UnauthorizedException("Invalid admin credentials.");
    }

    return { ok: true as const };
  }

  @Get("session")
  @UseGuards(AdminAuthGuard)
  checkSession() {
    return { ok: true as const };
  }

  @Get("events")
  @UseGuards(AdminAuthGuard)
  listEvents(@Query("status") status?: string) {
    return this.adminService.listEvents(status ?? "PENDING");
  }

  @Post("events/:id/approve")
  @UseGuards(AdminAuthGuard)
  approve(@Param("id", ParseIntPipe) id: number) {
    return this.adminService.setStatus(id, "PUBLISHED");
  }

  @Post("events/:id/reject")
  @UseGuards(AdminAuthGuard)
  reject(@Param("id", ParseIntPipe) id: number) {
    return this.adminService.setStatus(id, "REJECTED");
  }

  @Delete("events/:id")
  @UseGuards(AdminAuthGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.adminService.deleteEvent(id);
  }
}
