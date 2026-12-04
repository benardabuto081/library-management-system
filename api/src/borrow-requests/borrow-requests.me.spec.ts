import { jest } from '@jest/globals';
import 'reflect-metadata';
import { ExecutionContext } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { BorrowStatus, Role } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ROLES_KEY } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowRequestsController } from './borrow-requests.controller';
import { BorrowRequestsService } from './borrow-requests.service';
import { ListMyBorrowRequestsQueryDto } from './dto/list-my-borrow-requests-query.dto';

function makePrisma() {
  return {
    borrowRequest: {
      findMany: jest.fn<any>(),
      count: jest.fn<any>(),
      aggregate: jest.fn<any>(),
    },
  };
}

describe('BorrowRequestsService.findMine', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: BorrowRequestsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new BorrowRequestsService(prisma as any);
    prisma.borrowRequest.findMany.mockResolvedValue([{ id: 'r1' }]);
    prisma.borrowRequest.count.mockResolvedValue(1);
    prisma.borrowRequest.aggregate.mockResolvedValue({ _sum: { fineAmount: 4.5 } });
  });

  it('filters by the caller userId only and returns data, meta and totalFines', async () => {
    const result = await service.findMine('user-1', {});
    expect(prisma.borrowRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' }, orderBy: { createdAt: 'desc' }, skip: 0, take: 10 }),
    );
    expect(result.data).toEqual([{ id: 'r1' }]);
    expect(result.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
    expect(result.totalFines).toBe(4.5);
  });

  it('adds the status filter when given', async () => {
    await service.findMine('user-1', { status: BorrowStatus.APPROVED });
    expect(prisma.borrowRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1', status: BorrowStatus.APPROVED } }),
    );
  });

  it('applies pagination', async () => {
    prisma.borrowRequest.count.mockResolvedValue(25);
    const result = await service.findMine('user-1', { page: 3, limit: 5 });
    expect(prisma.borrowRequest.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 10, take: 5 }));
    expect(result.meta.totalPages).toBe(5);
  });

  it('computes totalFines over all of the user requests, ignoring the status filter', async () => {
    await service.findMine('user-1', { status: BorrowStatus.PENDING });
    expect(prisma.borrowRequest.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' } }),
    );
  });

  it('rounds totalFines to 2 decimals', async () => {
    prisma.borrowRequest.aggregate.mockResolvedValue({ _sum: { fineAmount: 4.500000000001 } });
    const result = await service.findMine('user-1', {});
    expect(result.totalFines).toBe(4.5);
  });

  it('returns totalFines 0 and no data for a user with no requests', async () => {
    prisma.borrowRequest.findMany.mockResolvedValue([]);
    prisma.borrowRequest.count.mockResolvedValue(0);
    prisma.borrowRequest.aggregate.mockResolvedValue({ _sum: { fineAmount: null } });
    const result = await service.findMine('user-1', {});
    expect(result.data).toEqual([]);
    expect(result.totalFines).toBe(0);
    expect(result.meta.total).toBe(0);
  });
});

describe('BorrowRequestsController GET /me', () => {
  const proto = BorrowRequestsController.prototype as any;
  const guard = new RolesGuard(new Reflector());
  const contextFor = (user: unknown): ExecutionContext =>
    ({
      getHandler: () => proto.findMine,
      getClass: () => BorrowRequestsController,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  it('requires JwtAuthGuard and RolesGuard on the class', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, BorrowRequestsController)).toEqual([JwtAuthGuard, RolesGuard]);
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
    const controller = new BorrowRequestsController(service as any);
    await controller.findMine({ user: { id: 'user-from-token' } }, { page: 2 });
    expect(service.findMine).toHaveBeenCalledWith('user-from-token', { page: 2 });
  });
});

describe('ListMyBorrowRequestsQueryDto validation', () => {
  const errorsFor = async (body: object) => validate(plainToInstance(ListMyBorrowRequestsQueryDto, body) as object);

  it.each([{ page: '0' }, { limit: '500' }, { limit: '0' }, { status: 'BANANA' }])('rejects %p', async (body) => {
    expect((await errorsFor(body)).length).toBeGreaterThan(0);
  });

  it('accepts valid values and converts numbers', async () => {
    const ok = plainToInstance(ListMyBorrowRequestsQueryDto, { page: '2', limit: '20', status: 'RETURNED' });
    expect(await validate(ok)).toHaveLength(0);
    expect(ok.page).toBe(2);
    expect(ok.limit).toBe(20);
  });

  it('accepts an empty query', async () => {
    expect(await errorsFor({})).toHaveLength(0);
  });
});
