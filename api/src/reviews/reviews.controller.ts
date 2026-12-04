import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateReviewDto } from './dto/create-review.dto';
import { ListReviewsQueryDto } from './dto/list-reviews-query.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewsService } from './reviews.service';

@Controller()
export class ReviewsController {
  constructor(private readonly service: ReviewsService) {}

  // Public: list reviews for a book with average rating and count.
  @Get('books/:bookId/reviews')
  listForBook(
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Query() query: ListReviewsQueryDto,
  ) {
    return this.service.listForBook(bookId, query);
  }

  // Patron only: submit a review.
  @Post('books/:bookId/reviews')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATRON)
  create(
    @Request() req: any,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.service.create(bookId, req.user.id, dto);
  }

  // Public: review details.
  @Get('reviews/:id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  // Patron only, and only the author (checked in the service).
  @Patch('reviews/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATRON)
  update(
    @Request() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.service.update(id, req.user.id, dto);
  }

  // Author or librarian (checked in the service).
  @Delete('reviews/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATRON, Role.LIBRARIAN)
  remove(@Request() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id, { id: req.user.id, role: req.user.role });
  }
}
