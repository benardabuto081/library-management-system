import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { checkSlot } from './booking-time';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateSpaceDto } from './dto/create-space.dto';
import { ListMyBookingsQueryDto } from './dto/list-my-bookings-query.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';

// Reads the Prisma error code (P2002, P2025...) without importing error classes.
function prismaCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBookingDto) {
    const slotError = checkSlot(dto.date, dto.startTime, dto.endTime);
    if (slotError) throw new BadRequestException(slotError);
    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) throw new NotFoundException('Study space not found');
    const bookingDate = new Date(`${dto.date}T00:00:00Z`);
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const conflict = await tx.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              date: bookingDate,
              status: BookingStatus.CONFIRMED,
              startTime: { lt: dto.endTime },
              endTime: { gt: dto.startTime },
            },
            select: { id: true },
          });
          if (conflict) {
            throw new ConflictException('This space is already booked for the requested time slot');
          }
          return tx.booking.create({
            data: {
              userId,
              spaceId: dto.spaceId,
              date: bookingDate,
              startTime: dto.startTime,
              endTime: dto.endTime,
            },
            include: { space: true, user: { select: { id: true, name: true, email: true } } },
          });
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error) {
      // Two simultaneous bookings for the same slot: the database aborts one of them.
      if (prismaCode(error) === 'P2034') {
        throw new ConflictException('This space is already booked for the requested time slot');
      }
      throw error;
    }
  }

  async findMine(userId: string, query: ListMyBookingsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const where = query.status ? { userId, status: query.status } : { userId };
    const [data, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        include: { space: true },
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  findAll() {
    return this.prisma.booking.findMany({
      include: { space: true, user: { select: { id: true, name: true, email: true } } },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async cancel(id: string, user: { id: string; role: Role }) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== user.id && user.role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only cancel your own booking');
    }
    const result = await this.prisma.booking.updateMany({
      where: { id, status: BookingStatus.CONFIRMED },
      data: { status: BookingStatus.CANCELLED },
    });
    if (result.count === 0) throw new ConflictException('Booking is already cancelled');
    return this.prisma.booking.findUnique({ where: { id }, include: { space: true } });
  }

  listSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  async createSpace(dto: CreateSpaceDto) {
    try {
      return await this.prisma.space.create({ data: { name: dto.name, capacity: dto.capacity } });
    } catch (error) {
      if (prismaCode(error) === 'P2002') throw new ConflictException('A space with this name already exists');
      throw error;
    }
  }

  async updateSpace(id: string, dto: UpdateSpaceDto) {
    if (dto.name === undefined && dto.capacity === undefined) {
      throw new BadRequestException('Provide a name or a capacity to update');
    }
    try {
      return await this.prisma.space.update({
        where: { id },
        data: { name: dto.name, capacity: dto.capacity },
      });
    } catch (error) {
      const code = prismaCode(error);
      if (code === 'P2025') throw new NotFoundException('Study space not found');
      if (code === 'P2002') throw new ConflictException('A space with this name already exists');
      throw error;
    }
  }

  async deleteSpace(id: string) {
    const space = await this.prisma.space.findUnique({ where: { id }, select: { id: true } });
    if (!space) throw new NotFoundException('Study space not found');
    const confirmed = await this.prisma.booking.count({
      where: { spaceId: id, status: BookingStatus.CONFIRMED },
    });
    if (confirmed > 0) {
      throw new ConflictException('Cannot delete a space that has confirmed bookings. Cancel them first.');
    }
    try {
      await this.prisma.space.delete({ where: { id } });
    } catch (error) {
      if (prismaCode(error) === 'P2025') throw new NotFoundException('Study space not found');
      throw error;
    }
    return { id, deleted: true };
  }
}
