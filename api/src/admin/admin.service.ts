import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, BorrowStatus } from '@prisma/client';
import { libraryNow } from '../bookings/booking-time';
import { PrismaService } from '../prisma/prisma.service';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';

// Never include the password hash.
const safeUser = { id: true, name: true, email: true, role: true, createdAt: true };

function prismaCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async stats() {
    const today = new Date(`${libraryNow().date}T00:00:00Z`);
    const [books, pendingBorrows, activeBookings, fines] = await Promise.all([
      this.prisma.book.aggregate({ _count: { _all: true }, _sum: { availableCopies: true } }),
      this.prisma.borrowRequest.count({ where: { status: BorrowStatus.PENDING } }),
      this.prisma.booking.count({ where: { status: BookingStatus.CONFIRMED, date: { gte: today } } }),
      this.prisma.borrowRequest.aggregate({ _sum: { fineAmount: true } }),
    ]);
    return {
      totalBooks: books._count._all,
      availableCopies: books._sum.availableCopies ?? 0,
      pendingBorrows,
      activeBookings,
      totalFines: Math.round((fines._sum.fineAmount ?? 0) * 100) / 100,
    };
  }

  async listUsers(query: ListUsersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const where: any = {};
    if (query.role) where.role = query.role;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: safeUser,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async updateRole(id: string, actorId: string, dto: UpdateUserRoleDto) {
    if (id === actorId) throw new ForbiddenException('You cannot change your own role');
    try {
      return await this.prisma.user.update({ where: { id }, data: { role: dto.role }, select: safeUser });
    } catch (error) {
      if (prismaCode(error) === 'P2025') throw new NotFoundException('User not found');
      throw error;
    }
  }
}
