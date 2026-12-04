import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// Reads the Prisma error code (P2002, P2003, P2025...) without importing error classes.
function prismaCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

@Injectable()
export class ReadingListService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.readingListItem.findMany({
      where: { userId },
      include: { book: { include: { genre: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async check(userId: string, bookId: string) {
    const item = await this.prisma.readingListItem.findUnique({
      where: { userId_bookId: { userId, bookId } },
      select: { id: true },
    });
    return { bookId, saved: item !== null };
  }

  async add(userId: string, bookId: string) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    if (!book) throw new NotFoundException('Book not found');
    try {
      return await this.prisma.readingListItem.create({
        data: { userId, bookId },
        include: { book: { include: { genre: true } } },
      });
    } catch (error) {
      const code = prismaCode(error);
      if (code === 'P2002') throw new ConflictException('Book is already on your reading list');
      if (code === 'P2003') throw new UnauthorizedException('User account no longer exists');
      throw error;
    }
  }

  async remove(userId: string, bookId: string) {
    try {
      await this.prisma.readingListItem.delete({
        where: { userId_bookId: { userId, bookId } },
      });
    } catch (error) {
      if (prismaCode(error) === 'P2025') {
        throw new NotFoundException('Book is not on your reading list');
      }
      throw error;
    }
    return { bookId, removed: true };
  }
}
