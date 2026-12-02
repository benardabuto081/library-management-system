import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { BooksService } from './books.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('books')
export class BooksController {
  constructor(private readonly booksService: BooksService) {}
  @Get()
  findAll(@Query('genreId') genreId?: string, @Query('search') search?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.booksService.findAll({ genreId, search, page: page ? Number(page) : undefined, limit: limit ? Number(limit) : undefined });
  }
  @Get(':id') findOne(@Param('id') id: string) { return this.booksService.findOne(id); }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles(Role.LIBRARIAN)
  @Post() create(@Body() dto: CreateBookDto) { return this.booksService.create(dto); }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles(Role.LIBRARIAN)
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateBookDto) { return this.booksService.update(id, dto); }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles(Role.LIBRARIAN)
  @Delete(':id') remove(@Param('id') id: string) { return this.booksService.remove(id); }
}
