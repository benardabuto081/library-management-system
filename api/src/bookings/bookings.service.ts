import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { ListMyBookingsQueryDto } from './dto/list-my-bookings-query.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBookingDto) {
    if (dto.startTime >= dto.endTime) {
      throw new BadRequestException('endTime must be after startTime');
    }
    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) throw new NotFoundException('Study space not found');
    const bookingDate = new Date(dto.date);
    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date: bookingDate,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });
    if (conflict) {
      throw new ConflictException('This space is already booked for the requested time slot');
    }
    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: bookingDate,
        startTime: dto.startTime,
        endTime: dto.endTime,
      },
      include: { space: true, user: { select: { id: true, name: true, email: true } } },
    });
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
}
