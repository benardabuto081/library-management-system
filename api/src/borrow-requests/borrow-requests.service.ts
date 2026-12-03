import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) throw new NotFoundException('Book not found');
    if (book.availableCopies < 1) throw new BadRequestException('No copies available');
    const dueDate = dto.dueDate ? new Date(dto.dueDate) : new Date(Date.now() + 14 * 86400000);
    return this.prisma.borrowRequest.create({
      data: { userId, bookId: dto.bookId, dueDate },
      include: { book: true },
    });
  }

  findAll() {
    return this.prisma.borrowRequest.findMany({
      include: { user: { select: { id: true, name: true, email: true } }, book: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(id: string, dto: UpdateBorrowRequestDto) {
    const existing = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Borrow request not found');
    const returnDate = dto.status === BorrowStatus.RETURNED ? new Date() : existing.returnDate;
    const fineAmount =
      dto.status === BorrowStatus.RETURNED && existing.dueDate && returnDate
        ? calculateFine(existing.dueDate, returnDate, dto.ratePerDay ?? 1.5)
        : existing.fineAmount;
    if (dto.status === BorrowStatus.APPROVED && existing.status !== BorrowStatus.APPROVED) {
      await this.prisma.book.update({ where: { id: existing.bookId }, data: { availableCopies: { decrement: 1 } } });
    }
    if (dto.status === BorrowStatus.RETURNED && existing.status === BorrowStatus.APPROVED) {
      await this.prisma.book.update({ where: { id: existing.bookId }, data: { availableCopies: { increment: 1 } } });
    }
    return this.prisma.borrowRequest.update({
      where: { id },
      data: { status: dto.status, returnDate, fineAmount },
      include: { user: { select: { id: true, name: true, email: true } }, book: true },
    });
  }
}
