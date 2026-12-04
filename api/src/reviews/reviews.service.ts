import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { ListReviewsQueryDto } from './dto/list-reviews-query.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

// Only expose the reviewer's id and name publicly (never email or password).
const reviewInclude = { user: { select: { id: true, name: true } } };

// Reads the Prisma error code (P2002, P2003, P2025...) without importing error classes.
function prismaCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForBook(bookId: string, query: ListReviewsQueryDto) {
    await this.ensureBookExists(bookId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [stats, reviews] = await Promise.all([
      this.prisma.review.aggregate({
        where: { bookId },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      this.prisma.review.findMany({
        where: { bookId },
        include: reviewInclude,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    const reviewCount = stats._count._all;
    const averageRating =
      stats._avg.rating === null ? 0 : Math.round(stats._avg.rating * 10) / 10;
    return {
      averageRating,
      reviewCount,
      reviews,
      meta: { total: reviewCount, page, limit, totalPages: Math.ceil(reviewCount / limit) },
    };
  }

  async create(bookId: string, userId: string, dto: CreateReviewDto) {
    await this.ensureBookExists(bookId);
    try {
      return await this.prisma.review.create({
        data: { bookId, userId, rating: dto.rating, comment: dto.comment },
        include: reviewInclude,
      });
    } catch (error) {
      const code = prismaCode(error);
      if (code === 'P2002') {
        throw new ConflictException('You have already reviewed this book');
      }
      if (code === 'P2003') {
        // A foreign key failed: either the book was just deleted, or the user no longer exists.
        await this.ensureBookExists(bookId);
        throw new UnauthorizedException('User account no longer exists');
      }
      throw error;
    }
  }

  async findOne(id: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: reviewInclude,
    });
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }

  async update(id: string, userId: string, dto: UpdateReviewDto) {
    if (dto.rating === undefined && dto.comment === undefined) {
      throw new BadRequestException('Provide a rating or a comment to update');
    }
    const review = await this.findOne(id);
    if (review.userId !== userId) {
      throw new ForbiddenException('You can only edit your own review');
    }
    try {
      return await this.prisma.review.update({
        where: { id },
        data: { rating: dto.rating, comment: dto.comment },
        include: reviewInclude,
      });
    } catch (error) {
      if (prismaCode(error) === 'P2025') throw new NotFoundException('Review not found');
      throw error;
    }
  }

  async remove(id: string, user: { id: string; role: Role }) {
    const review = await this.findOne(id);
    if (review.userId !== user.id && user.role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only delete your own review');
    }
    try {
      await this.prisma.review.delete({ where: { id } });
    } catch (error) {
      if (prismaCode(error) === 'P2025') throw new NotFoundException('Review not found');
      throw error;
    }
    return { id, deleted: true };
  }

  private async ensureBookExists(bookId: string) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    if (!book) throw new NotFoundException('Book not found');
  }
}
