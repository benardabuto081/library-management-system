import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { AddToReadingListDto } from './dto/add-to-reading-list.dto';
import { ReadingListService } from './reading-list.service';

@Controller('reading-list')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReadingListController {
  constructor(private readonly service: ReadingListService) {}

  // The logged-in user's saved books, newest first.
  @Get()
  list(@Request() req: any) {
    return this.service.list(req.user.id);
  }

  // Is this book already on my list?
  @Get(':bookId')
  check(@Request() req: any, @Param('bookId', ParseUUIDPipe) bookId: string) {
    return this.service.check(req.user.id, bookId);
  }

  // Save a book to my list.
  @Post()
  add(@Request() req: any, @Body() dto: AddToReadingListDto) {
    return this.service.add(req.user.id, dto.bookId);
  }

  // Remove a book from my list.
  @Delete(':bookId')
  remove(@Request() req: any, @Param('bookId', ParseUUIDPipe) bookId: string) {
    return this.service.remove(req.user.id, bookId);
  }
}
