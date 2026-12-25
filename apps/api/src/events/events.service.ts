import { randomBytes } from "node:crypto";
import type { EventQueryParams } from "@bettercabanatuan/shared";
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateEventDto } from "./dto/create-event.dto";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(params?: EventQueryParams) {
    const where: Prisma.EventWhereInput = {
      status: "PUBLISHED",
    };

    if (params?.barangay && params.barangay !== "all") {
      where.OR = [
        { barangay: { slug: params.barangay } },
        { isCityWide: true },
      ];
    }

    if (params?.category && params.category !== "all") {
      where.category = params.category;
    }

    if (params?.when && params.when !== "all") {
      const now = new Date();
      const startOfToday = new Date(now);
      startOfToday.setHours(0, 0, 0, 0);

      if (params.when === "today") {
        const endOfToday = new Date(startOfToday);
        endOfToday.setDate(endOfToday.getDate() + 1);
        where.startAt = { gte: startOfToday, lt: endOfToday };
      } else if (params.when === "week") {
        const endOfWeek = new Date(startOfToday);
        endOfWeek.setDate(endOfWeek.getDate() + 7);
        where.startAt = { gte: startOfToday, lt: endOfWeek };
      } else if (params.when === "weekend") {
        const day = startOfToday.getDay();
        const daysUntilSat = day === 0 ? -1 : 6 - day;
        const satStart = new Date(startOfToday);
        satStart.setDate(satStart.getDate() + daysUntilSat);
        const monStart = new Date(satStart);
        monStart.setDate(monStart.getDate() + 2);
        where.startAt = { gte: satStart, lt: monStart };
      }
    }

    const events = await this.prisma.event.findMany({
      where,
      include: { barangay: true },
      orderBy: { startAt: "asc" },
    });

    const search = params?.search?.trim().toLowerCase();
    if (!search) return events;

    return events.filter(
      (ev) =>
        ev.title.toLowerCase().includes(search) ||
        ev.description.toLowerCase().includes(search) ||
        ev.venue.toLowerCase().includes(search) ||
        ev.organizerName.toLowerCase().includes(search) ||
        (ev.barangay?.name.toLowerCase().includes(search) ?? false)
    );
  }

  async findBySlug(slug: string) {
    const event = await this.prisma.event.findFirst({
      where: { slug, status: "PUBLISHED" },
      include: { barangay: true },
    });

    if (!event) {
      throw new NotFoundException(`Event "${slug}" not found`);
    }

    return event;
  }

  async create(dto: CreateEventDto) {
    let barangayId: number | null = null;
    if (dto.barangaySlug && dto.barangaySlug !== "city-wide") {
      const barangay = await this.prisma.barangay.findUnique({
        where: { slug: dto.barangaySlug },
      });
      if (!barangay) {
        throw new BadRequestException(`Unknown barangay slug "${dto.barangaySlug}"`);
      }
      barangayId = barangay.id;
    }

    const baseSlug = slugify(dto.title) || "community-event";
    const uniqueSlug = await this.allocateSlug(baseSlug);

    return this.prisma.event.create({
      data: {
        slug: uniqueSlug,
        title: dto.title.trim(),
        description: dto.description.trim(),
        category: dto.category,
        organizerName: dto.organizerName.trim(),
        organizerType: dto.organizerType ?? "COMMUNITY",
        venue: dto.venue.trim(),
        startAt: new Date(dto.startAt),
        endAt: dto.endAt ? new Date(dto.endAt) : null,
        isFree: dto.isFree ?? true,
        isCityWide: dto.isCityWide ?? dto.barangaySlug === "city-wide",
        posterUrl: dto.posterUrl?.trim() || null,
        sourceUrl: dto.sourceUrl?.trim() || null,
        mapsQuery: dto.mapsQuery?.trim() || `${dto.venue.trim()}, Cabanatuan City`,
        barangayId,
        status: "PENDING",
      },
      include: { barangay: true },
    });
  }

  private async allocateSlug(baseSlug: string): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = `${baseSlug}-${randomBytes(4).toString("hex")}`;
      const existing = await this.prisma.event.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!existing) return candidate;
    }
    return `${baseSlug}-${randomBytes(8).toString("hex")}`;
  }
}
