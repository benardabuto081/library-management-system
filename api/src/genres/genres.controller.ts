import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { GenresService } from './genres.service';
import { CreateGenreDto } from './dto/create-genre.dto';
import { UpdateGenreDto } from './dto/update-genre.dto';

@Controller('genres')
export class GenresController {
  constructor(private readonly genresService: GenresService) {}
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles(Role.LIBRARIAN)
  @Post() create(@Body() dto: CreateGenreDto) { return this.genresService.create(dto); }
  @Get() findAll() { return this.genresService.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.genresService.findOne(id); }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles(Role.LIBRARIAN)
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateGenreDto) { return this.genresService.update(id, dto); }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles(Role.LIBRARIAN)
  @Delete(':id') remove(@Param('id') id: string) { return this.genresService.remove(id); }
}
