import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}
  async create(dto: CreateBookDto) {
    try {
      return await this.prisma.book.create({ data: { ...dto, publishedYear: dto.publishedYear ?? new Date().getFullYear(), availableCopies: dto.availableCopies ?? dto.totalCopies }, include: { genre: true } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('A book with this ISBN already exists');
      throw e;
    }
  }
  async findAll(q: { genreId?: string; search?: string; page?: number; limit?: number }) {
    const page = Number(q.page) || 1, limit = Number(q.limit) || 10, where: any = {};
    if (q.genreId) where.genreId = q.genreId;
    if (q.search) where.OR = [{ title: { contains: q.search, mode: 'insensitive' } }, { author: { contains: q.search, mode: 'insensitive' } }];
    const [data, total] = await Promise.all([
      this.prisma.book.findMany({ where, skip: (page - 1) * limit, take: limit, include: { genre: true }, orderBy: { title: 'asc' } }),
      this.prisma.book.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }
  async findOne(id: string) { const b = await this.prisma.book.findUnique({ where: { id }, include: { genre: true, reviews: true } }); if (!b) throw new NotFoundException('Book not found'); return b; }
  async update(id: string, dto: UpdateBookDto) { await this.findOne(id); return this.prisma.book.update({ where: { id }, data: dto, include: { genre: true } }); }
  async remove(id: string) { await this.findOne(id); return this.prisma.book.delete({ where: { id } }); }
}
