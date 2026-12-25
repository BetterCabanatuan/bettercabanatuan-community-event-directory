import { EVENT_STATUS_VALUES, type EventStatus } from "@bettercabanatuan/shared";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listEvents(status?: string) {
    const where: Prisma.EventWhereInput = {};
    if (status && status !== "all") {
      if (!EVENT_STATUS_VALUES.includes(status as EventStatus)) {
        throw new BadRequestException(
          "status must be PENDING, PUBLISHED, REJECTED, or all"
        );
      }
      where.status = status;
    }

    return this.prisma.event.findMany({
      where,
      include: { barangay: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
  }

  async setStatus(id: number, status: EventStatus) {
    await this.requireEvent(id);
    return this.prisma.event.update({
      where: { id },
      data: { status },
      include: { barangay: true },
    });
  }

  async deleteEvent(id: number) {
    await this.requireEvent(id);
    await this.prisma.event.delete({ where: { id } });
    return { ok: true, id };
  }

  private async requireEvent(id: number) {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    return event;
  }
}
