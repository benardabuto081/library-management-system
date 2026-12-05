import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { ListMyBorrowRequestsQueryDto } from './dto/list-my-borrow-requests-query.dto';
import { checkDueDate, DEFAULT_LOAN_DAYS, parseDueDate } from './due-date';
import { calculateFine } from './fine-calculator';

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) throw new NotFoundException('Book not found');
    if (dto.dueDate !== undefined) {
      const dueError = checkDueDate(dto.dueDate);
      if (dueError) throw new BadRequestException(dueError);
    }
    if (book.availableCopies < 1) throw new BadRequestException('No copies available');
    const active = await this.prisma.borrowRequest.findFirst({
      where: { userId, bookId: dto.bookId, status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] } },
      select: { id: true },
    });
    if (active) throw new ConflictException('You already have an active request for this book');
    const dueDate = dto.dueDate ? (parseDueDate(dto.dueDate) as Date) : new Date(Date.now() + DEFAULT_LOAN_DAYS * 86400000);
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

  async findMine(userId: string, query: ListMyBorrowRequestsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const where = query.status ? { userId, status: query.status } : { userId };
    const [data, total, fines] = await Promise.all([
      this.prisma.borrowRequest.findMany({
        where,
        include: { book: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.borrowRequest.count({ where }),
      this.prisma.borrowRequest.aggregate({ where: { userId }, _sum: { fineAmount: true } }),
    ]);
    const totalFines = Math.round((fines._sum.fineAmount ?? 0) * 100) / 100;
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) }, totalFines };
  }

  async updateStatus(id: string, dto: UpdateBorrowRequestDto) {
    const existing = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Borrow request not found');

    const allowed: Record<BorrowStatus, BorrowStatus[]> = {
      [BorrowStatus.PENDING]: [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
      [BorrowStatus.APPROVED]: [BorrowStatus.RETURNED],
      [BorrowStatus.RETURNED]: [],
      [BorrowStatus.REJECTED]: [],
    };
    if (!allowed[existing.status].includes(dto.status)) {
      throw new ConflictException(`Cannot change a ${existing.status} request to ${dto.status}`);
    }

    const returnDate = dto.status === BorrowStatus.RETURNED ? new Date() : null;
    const fineAmount =
      dto.status === BorrowStatus.RETURNED && existing.dueDate && returnDate
        ? calculateFine(existing.dueDate, returnDate, dto.ratePerDay ?? 1.5)
        : existing.fineAmount;

    return this.prisma.$transaction(async (tx) => {
      // Only one concurrent caller can move the request out of its current status.
      const changed = await tx.borrowRequest.updateMany({
        where: { id, status: existing.status },
        data: {
          status: dto.status,
          fineAmount,
          ...(returnDate ? { returnDate } : {}),
        },
      });
      if (changed.count === 0) {
        throw new ConflictException('This request was changed by someone else. Reload and try again.');
      }

      if (dto.status === BorrowStatus.APPROVED) {
        const stock = await tx.book.updateMany({
          where: { id: existing.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });
        if (stock.count === 0) throw new ConflictException('No copies available to approve this request');
      }
      if (dto.status === BorrowStatus.RETURNED) {
        await tx.book.update({ where: { id: existing.bookId }, data: { availableCopies: { increment: 1 } } });
      }

      return tx.borrowRequest.findUnique({
        where: { id },
        include: { user: { select: { id: true, name: true, email: true } }, book: true },
      });
    });
  }
}
