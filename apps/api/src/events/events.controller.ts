import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { getClientIp } from "../common/client-ip";
import { RateLimitService, readPositiveInt } from "../common/rate-limit.service";
import { TurnstileService } from "../turnstile/turnstile.service";
import { CreateEventDto } from "./dto/create-event.dto";
import { EventsService } from "./events.service";

@Controller("events")
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
    private readonly turnstile: TurnstileService,
    private readonly rateLimit: RateLimitService
  ) {}

  @Get()
  findAll(
    @Query("barangay") barangay?: string,
    @Query("category") category?: string,
    @Query("search") search?: string,
    @Query("when") when?: string
  ) {
    return this.eventsService.findAll({ barangay, category, search, when });
  }

  @Get(":slug")
  findOne(@Param("slug") slug: string) {
    return this.eventsService.findBySlug(slug);
  }

  @Post()
  async create(@Body() dto: CreateEventDto, @Req() req: Request) {
    const ip = getClientIp(req);
    this.rateLimit.consume({
      key: `submit:${ip}`,
      limit: readPositiveInt("RATE_LIMIT_SUBMIT_MAX", 5),
      windowMs: readPositiveInt("RATE_LIMIT_SUBMIT_WINDOW_MS", 10 * 60 * 1000),
    });
    await this.turnstile.verify(dto.turnstileToken, ip);
    return this.eventsService.create(dto);
  }
}
