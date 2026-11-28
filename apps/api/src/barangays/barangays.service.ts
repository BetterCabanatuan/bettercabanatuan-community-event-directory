import type { BarangayQueryParams } from "@bettercabanatuan/shared";
import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class BarangaysService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(params?: BarangayQueryParams) {
    const search = params?.search?.trim();
    const poblacionFilter =
      params?.poblacion === "true"
        ? true
        : params?.poblacion === "false"
          ? false
          : undefined;

    const barangays = await this.prisma.barangay.findMany({
      where: {
        ...(poblacionFilter !== undefined ? { isPoblacion: poblacionFilter } : {}),
      },
      include: {
        _count: {
          select: {
            events: {
              where: { status: "PUBLISHED" },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    if (!search) return barangays;
    const q = search.toLowerCase();
    return barangays.filter(
      (b) => b.name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q)
    );
  }

  async findBySlug(slug: string) {
    const barangay = await this.prisma.barangay.findUnique({
      where: { slug },
      include: {
        events: {
          where: { status: "PUBLISHED" },
          orderBy: { startAt: "asc" },
          include: { barangay: true },
        },
        _count: {
          select: {
            events: { where: { status: "PUBLISHED" } },
          },
        },
      },
    });

    if (!barangay) {
      throw new NotFoundException(`Barangay "${slug}" not found`);
    }

    const cityWideEvents = await this.prisma.event.findMany({
      where: {
        status: "PUBLISHED",
        isCityWide: true,
        NOT: { barangayId: barangay.id },
      },
      include: { barangay: true },
      orderBy: { startAt: "asc" },
      take: 6,
    });

    return {
      ...barangay,
      cityWideEvents,
    };
  }
}
