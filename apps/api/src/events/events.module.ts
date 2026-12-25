import { Module } from "@nestjs/common";
import { TurnstileService } from "../turnstile/turnstile.service";
import { EventsController } from "./events.controller";
import { EventsService } from "./events.service";

@Module({
  controllers: [EventsController],
  providers: [EventsService, TurnstileService],
  exports: [EventsService],
})
export class EventsModule {}
