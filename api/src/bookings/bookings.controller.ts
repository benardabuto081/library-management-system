import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, Request, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateSpaceDto } from './dto/create-space.dto';
import { ListMyBookingsQueryDto } from './dto/list-my-bookings-query.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';

@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {
  constructor(private readonly service: BookingsService) {}

  @Get('spaces')
  listSpaces() {
    return this.service.listSpaces();
  }

  @Post('spaces')
  @Roles(Role.LIBRARIAN)
  createSpace(@Body() dto: CreateSpaceDto) {
    return this.service.createSpace(dto);
  }

  @Patch('spaces/:id')
  @Roles(Role.LIBRARIAN)
  updateSpace(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateSpaceDto) {
    return this.service.updateSpace(id, dto);
  }

  @Delete('spaces/:id')
  @Roles(Role.LIBRARIAN)
  deleteSpace(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteSpace(id);
  }

  @Post()
  create(@Request() req: any, @Body() dto: CreateBookingDto) {
    return this.service.create(req.user.userId || req.user.id || req.user.sub, dto);
  }

  @Get('me')
  @Roles(Role.PATRON)
  findMine(@Request() req: any, @Query() query: ListMyBookingsQueryDto) {
    return this.service.findMine(req.user.id, query);
  }

  @Get()
  @Roles(Role.LIBRARIAN)
  findAll() {
    return this.service.findAll();
  }

  @Patch(':id/cancel')
  @Roles(Role.PATRON, Role.LIBRARIAN)
  cancel(@Request() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.cancel(id, { id: req.user.id, role: req.user.role });
  }
}
