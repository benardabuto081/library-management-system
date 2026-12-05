import { jest } from '@jest/globals';
import 'reflect-metadata';
import { ExecutionContext, ForbiddenException, NotFoundException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ROLES_KEY } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';

const NOW = new Date('2026-12-10T09:00:00Z');

function makePrisma() {
  return {
    book: { aggregate: jest.fn<any>() },
    borrowRequest: { count: jest.fn<any>(), aggregate: jest.fn<any>() },
    booking: { count: jest.fn<any>() },
    user: { findMany: jest.fn<any>(), count: jest.fn<any>(), update: jest.fn<any>() },
  };
}

describe('AdminService.stats', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: AdminService;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
    prisma = makePrisma();
    service = new AdminService(prisma as any);
    prisma.book.aggregate.mockResolvedValue({ _count: { _all: 16 }, _sum: { availableCopies: 40 } });
    prisma.borrowRequest.count.mockResolvedValue(3);
    prisma.booking.count.mockResolvedValue(5);
    prisma.borrowRequest.aggregate.mockResolvedValue({ _sum: { fineAmount: 4.500000000001 } });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns the contract shape with rounded fines', async () => {
    await expect(service.stats()).resolves.toEqual({
      totalBooks: 16,
      availableCopies: 40,
      pendingBorrows: 3,
      activeBookings: 5,
      totalFines: 4.5,
    });
  });

  it('returns zeros for empty sums', async () => {
    prisma.book.aggregate.mockResolvedValue({ _count: { _all: 0 }, _sum: { availableCopies: null } });
    prisma.borrowRequest.aggregate.mockResolvedValue({ _sum: { fineAmount: null } });
    const result = await service.stats();
    expect(result.availableCopies).toBe(0);
    expect(result.totalFines).toBe(0);
  });

  it('counts only PENDING borrows and CONFIRMED bookings dated today or later', async () => {
    await service.stats();
    expect(prisma.borrowRequest.count).toHaveBeenCalledWith({ where: { status: 'PENDING' } });
    expect(prisma.booking.count).toHaveBeenCalledWith({
      where: { status: 'CONFIRMED', date: { gte: new Date('2026-12-10T00:00:00Z') } },
    });
  });
});

describe('AdminService.listUsers', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: AdminService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new AdminService(prisma as any);
    prisma.user.findMany.mockResolvedValue([{ id: 'u1' }]);
    prisma.user.count.mockResolvedValue(1);
  });

  it('never selects the password', async () => {
    await service.listUsers({});
    const arg = prisma.user.findMany.mock.calls[0][0];
    expect(arg.select).toEqual({ id: true, name: true, email: true, role: true, createdAt: true });
    expect(arg.select.password).toBeUndefined();
  });

  it('returns data and meta with defaults', async () => {
    const result = await service.listUsers({});
    expect(result.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
    expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 10, where: {} }));
  });

  it('applies the role and search filters', async () => {
    await service.listUsers({ role: Role.PATRON, search: 'ann' });
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          role: Role.PATRON,
          OR: [
            { name: { contains: 'ann', mode: 'insensitive' } },
            { email: { contains: 'ann', mode: 'insensitive' } },
          ],
        },
      }),
    );
  });

  it('applies pagination', async () => {
    prisma.user.count.mockResolvedValue(25);
    const result = await service.listUsers({ page: 3, limit: 5 });
    expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 10, take: 5 }));
    expect(result.meta.totalPages).toBe(5);
  });
});

describe('AdminService.updateRole', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: AdminService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new AdminService(prisma as any);
  });

  it('updates the role and selects only safe fields', async () => {
    prisma.user.update.mockResolvedValue({ id: 'u2', role: Role.LIBRARIAN });
    await service.updateRole('u2', 'admin-1', { role: Role.LIBRARIAN });
    const arg = prisma.user.update.mock.calls[0][0];
    expect(arg.where).toEqual({ id: 'u2' });
    expect(arg.data).toEqual({ role: Role.LIBRARIAN });
    expect(arg.select.password).toBeUndefined();
  });

  it('throws 403 for your own account without touching the database', async () => {
    await expect(service.updateRole('admin-1', 'admin-1', { role: Role.PATRON })).rejects.toThrow(ForbiddenException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('throws 404 when the user is missing (P2025)', async () => {
    prisma.user.update.mockRejectedValue({ code: 'P2025' });
    await expect(service.updateRole('nope', 'admin-1', { role: Role.PATRON })).rejects.toThrow(NotFoundException);
  });

  it('rethrows unknown errors', async () => {
    const boom = new Error('db down');
    prisma.user.update.mockRejectedValue(boom);
    await expect(service.updateRole('u2', 'admin-1', { role: Role.PATRON })).rejects.toBe(boom);
  });
});

describe('AdminController access rules', () => {
  const proto = AdminController.prototype as any;
  const guard = new RolesGuard(new Reflector());
  const contextFor = (name: string, user: unknown): ExecutionContext =>
    ({
      getHandler: () => proto[name],
      getClass: () => AdminController,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  it('requires JwtAuthGuard and RolesGuard on the class', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, AdminController)).toEqual([JwtAuthGuard, RolesGuard]);
  });

  it('is LIBRARIAN only at class level', () => {
    expect(Reflect.getMetadata(ROLES_KEY, AdminController)).toEqual([Role.LIBRARIAN]);
  });

  it.each(['stats', 'listUsers', 'updateRole'])('rejects a PATRON on %s', (name) => {
    expect(guard.canActivate(contextFor(name, { id: 'p1', role: Role.PATRON }))).toBe(false);
  });

  it.each(['stats', 'listUsers', 'updateRole'])('rejects a missing user on %s', (name) => {
    expect(guard.canActivate(contextFor(name, undefined))).toBe(false);
  });

  it.each(['stats', 'listUsers', 'updateRole'])('allows a LIBRARIAN on %s', (name) => {
    expect(guard.canActivate(contextFor(name, { id: 'l1', role: Role.LIBRARIAN }))).toBe(true);
  });

  it('passes the user id from the token to updateRole', async () => {
    const service = { updateRole: jest.fn<any>() };
    const controller = new AdminController(service as any);
    await controller.updateRole({ user: { id: 'from-token' } }, 'u2', { role: Role.PATRON });
    expect(service.updateRole).toHaveBeenCalledWith('u2', 'from-token', { role: Role.PATRON });
  });
});

describe('Admin DTO validation', () => {
  const errors = async (cls: any, body: object) => validate(plainToInstance(cls, body) as object);

  it.each([{ limit: '500' }, { page: '0' }, { limit: '0' }, { role: 'ADMIN' }, { search: 'x'.repeat(101) }])(
    'rejects %p on the users query',
    async (body) => {
      expect((await errors(ListUsersQueryDto, body)).length).toBeGreaterThan(0);
    },
  );

  it('accepts valid query values and converts numbers', async () => {
    const dto = plainToInstance(ListUsersQueryDto, { page: '2', limit: '20', role: 'PATRON', search: '  ann ' });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.page).toBe(2);
    expect(dto.search).toBe('ann');
  });

  it('accepts an empty users query', async () => {
    expect(await errors(ListUsersQueryDto, {})).toHaveLength(0);
  });

  it.each([{}, { role: 'ADMIN' }, { role: 'patron' }])('rejects %p as a role update', async (body) => {
    expect((await errors(UpdateUserRoleDto, body)).length).toBeGreaterThan(0);
  });

  it.each(['PATRON', 'LIBRARIAN'])('accepts role %s', async (role) => {
    expect(await errors(UpdateUserRoleDto, { role })).toHaveLength(0);
  });
});
