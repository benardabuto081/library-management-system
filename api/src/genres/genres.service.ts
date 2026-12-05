import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGenreDto } from './dto/create-genre.dto';
import { UpdateGenreDto } from './dto/update-genre.dto';

@Injectable()
export class GenresService {
  constructor(private readonly prisma: PrismaService) {}
  async create(dto: CreateGenreDto) {
    if (await this.prisma.genre.findUnique({ where: { name: dto.name } })) throw new ConflictException('Genre exists');
    return this.prisma.genre.create({ data: dto });
  }
  findAll() { return this.prisma.genre.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { books: true } } } }); }
  async findOne(id: string) {
    const g = await this.prisma.genre.findUnique({ where: { id }, include: { books: true } });
    if (!g) throw new NotFoundException('Genre not found');
    return g;
  }
  async update(id: string, dto: UpdateGenreDto) { await this.findOne(id); return this.prisma.genre.update({ where: { id }, data: dto }); }
  async remove(id: string) {
    const genre = await this.findOne(id);
    if (genre.books.length > 0) {
      throw new ConflictException('Cannot delete a genre that still has books');
    }
    try {
      return await this.prisma.genre.delete({ where: { id } });
    } catch (error) {
      const code = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined;
      if (code === 'P2003') throw new ConflictException('Cannot delete a genre that still has books');
      if (code === 'P2025') throw new NotFoundException('Genre not found');
      throw error;
    }
  }
}
