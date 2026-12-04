import { jest } from '@jest/globals';
import 'reflect-metadata';
import { ExecutionContext } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { BookingStatus, Role } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ROLES_KEY } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { ListMyBookingsQueryDto } from './dto/list-my-bookings-query.dto';

function makePrisma() {
  return {
    booking: {
      findMany: jest.fn<any>(),
      count: jest.fn<any>(),
    },
  };
}

describe('BookingsService.findMine', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: BookingsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new BookingsService(prisma as any);
    prisma.booking.findMany.mockResolvedValue([{ id: 'b1' }]);
    prisma.booking.count.mockResolvedValue(1);
  });

  it('filters by the caller userId only, with space, ordered by date then start time', async () => {
    const result = await service.findMine('user-1', {});
    expect(prisma.booking.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-1' },
        include: { space: true },
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        skip: 0,
        take: 10,
      }),
    );
    expect(result.data).toEqual([{ id: 'b1' }]);
    expect(result.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
  });

  it('adds the status filter when given', async () => {
    await service.findMine('user-1', { status: BookingStatus.CANCELLED });
    expect(prisma.booking.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1', status: BookingStatus.CANCELLED } }),
    );
    expect(prisma.booking.count).toHaveBeenCalledWith({
      where: { userId: 'user-1', status: BookingStatus.CANCELLED },
    });
  });

  it('applies pagination', async () => {
    prisma.booking.count.mockResolvedValue(25);
    const result = await service.findMine('user-1', { page: 3, limit: 5 });
    expect(prisma.booking.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 10, take: 5 }));
    expect(result.meta.totalPages).toBe(5);
  });

  it('returns an empty page for a user with no bookings', async () => {
    prisma.booking.findMany.mockResolvedValue([]);
    prisma.booking.count.mockResolvedValue(0);
    const result = await service.findMine('user-1', {});
    expect(result.data).toEqual([]);
    expect(result.meta).toEqual({ total: 0, page: 1, limit: 10, totalPages: 0 });
  });
});

describe('BookingsController GET /me', () => {
  const proto = BookingsController.prototype as any;
  const guard = new RolesGuard(new Reflector());
  const contextFor = (user: unknown): ExecutionContext =>
    ({
      getHandler: () => proto.findMine,
      getClass: () => BookingsController,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  it('requires JwtAuthGuard and RolesGuard on the class', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, BookingsController)).toEqual([JwtAuthGuard, RolesGuard]);
  });

  it('is PATRON only', () => {
    expect(Reflect.getMetadata(ROLES_KEY, proto.findMine)).toEqual([Role.PATRON]);
  });

  it('rejects a LIBRARIAN', () => {
    expect(guard.canActivate(contextFor({ id: 'l1', role: Role.LIBRARIAN }))).toBe(false);
  });

  it('rejects a request with no authenticated user', () => {
    expect(guard.canActivate(contextFor(undefined))).toBe(false);
  });

  it('allows a PATRON', () => {
    expect(guard.canActivate(contextFor({ id: 'p1', role: Role.PATRON }))).toBe(true);
  });

  it('passes the user id from the token to the service', async () => {
    const service = { findMine: jest.fn<any>() };
    const controller = new BookingsController(service as any);
    await controller.findMine({ user: { id: 'user-from-token' } }, { page: 2 });
    expect(service.findMine).toHaveBeenCalledWith('user-from-token', { page: 2 });
  });
});

describe('ListMyBookingsQueryDto validation', () => {
  const errorsFor = async (body: object) => validate(plainToInstance(ListMyBookingsQueryDto, body) as object);

  it.each([{ page: '0' }, { limit: '500' }, { limit: '0' }, { status: 'BANANA' }])('rejects %p', async (body) => {
    expect((await errorsFor(body)).length).toBeGreaterThan(0);
  });

  it('accepts valid values and converts numbers', async () => {
    const ok = plainToInstance(ListMyBookingsQueryDto, { page: '2', limit: '20', status: 'CONFIRMED' });
    expect(await validate(ok)).toHaveLength(0);
    expect(ok.page).toBe(2);
    expect(ok.limit).toBe(20);
  });

  it('accepts an empty query', async () => {
    expect(await errorsFor({})).toHaveLength(0);
  });
});
