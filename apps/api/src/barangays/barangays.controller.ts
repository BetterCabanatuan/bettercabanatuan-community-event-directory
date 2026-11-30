import { Controller, Get, Param, Query } from "@nestjs/common";
import { BarangaysService } from "./barangays.service";

@Controller("barangays")
export class BarangaysController {
  constructor(private readonly barangaysService: BarangaysService) {}

  @Get()
  findAll(
    @Query("search") search?: string,
    @Query("urban") urban?: string,
    @Query("poblacion") poblacion?: string
  ) {
    return this.barangaysService.findAll({
      search,
      urban:
        urban ??
        (poblacion === "true"
          ? "true"
          : poblacion === "false"
            ? "false"
            : undefined),
    });
  }

  @Get(":slug")
  findOne(@Param("slug") slug: string) {
    return this.barangaysService.findBySlug(slug);
  }
}
