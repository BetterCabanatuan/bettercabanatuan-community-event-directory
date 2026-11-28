import { Controller, Get, Param, Query } from "@nestjs/common";
import { BarangaysService } from "./barangays.service";

@Controller("barangays")
export class BarangaysController {
  constructor(private readonly barangaysService: BarangaysService) {}

  @Get()
  findAll(
    @Query("search") search?: string,
    @Query("poblacion") poblacion?: string
  ) {
    return this.barangaysService.findAll({ search, poblacion });
  }

  @Get(":slug")
  findOne(@Param("slug") slug: string) {
    return this.barangaysService.findBySlug(slug);
  }
}
