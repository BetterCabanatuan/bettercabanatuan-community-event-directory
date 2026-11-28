import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { CreateEventDto } from "./dto/create-event.dto";
import { EventsService } from "./events.service";

@Controller("events")
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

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
  create(@Body() dto: CreateEventDto) {
    return this.eventsService.create(dto);
  }
}
