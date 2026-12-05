import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Request, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { ListMyBorrowRequestsQueryDto } from './dto/list-my-borrow-requests-query.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BorrowRequestsController {
  constructor(private readonly service: BorrowRequestsService) {}

  @Post()
  create(@Request() req: any, @Body() dto: CreateBorrowRequestDto) {
    return this.service.create(req.user.userId || req.user.id || req.user.sub, dto);
  }

  @Get('me')
  @Roles(Role.PATRON)
  findMine(@Request() req: any, @Query() query: ListMyBorrowRequestsQueryDto) {
    return this.service.findMine(req.user.id, query);
  }

  @Get()
  @Roles(Role.LIBRARIAN)
  findAll() {
    return this.service.findAll();
  }

  @Patch(':id')
  @Roles(Role.LIBRARIAN)
  updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateBorrowRequestDto) {
    return this.service.updateStatus(id, dto);
  }
}
