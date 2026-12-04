import { jest } from '@jest/globals';
import 'reflect-metadata';
import { ExecutionContext, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { BookingStatus, Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ROLES_KEY } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';

function makePrisma() {
  return {
    booking: {
      findUnique: jest.fn<any>(),
      updateMany: jest.fn<any>(),
    },
  };
}

describe('BookingsService.cancel', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: BookingsService;
  const booking = { id: 'b1', userId: 'user-1', status: BookingStatus.CONFIRMED };

  beforeEach(() => {
    prisma = makePrisma();
    service = new BookingsService(prisma as any);
  });

  it('lets the owner cancel and returns the booking with its space', async () => {
    prisma.booking.findUnique
      .mockResolvedValueOnce(booking)
      .mockResolvedValueOnce({ ...booking, status: BookingStatus.CANCELLED, space: { id: 's1' } });
    prisma.booking.updateMany.mockResolvedValue({ count: 1 });
    const result = await service.cancel('b1', { id: 'user-1', role: Role.PATRON });
    expect(result?.status).toBe(BookingStatus.CANCELLED);
    expect(prisma.booking.findUnique).toHaveBeenLastCalledWith({ where: { id: 'b1' }, include: { space: true } });
  });

  it('updates only a CONFIRMED booking', async () => {
    prisma.booking.findUnique.mockResolvedValue(booking);
    prisma.booking.updateMany.mockResolvedValue({ count: 1 });
    await service.cancel('b1', { id: 'user-1', role: Role.PATRON });
    expect(prisma.booking.updateMany).toHaveBeenCalledWith({
      where: { id: 'b1', status: BookingStatus.CONFIRMED },
      data: { status: BookingStatus.CANCELLED },
    });
  });

  it('lets a librarian cancel someone else booking', async () => {
    prisma.booking.findUnique.mockResolvedValue(booking);
    prisma.booking.updateMany.mockResolvedValue({ count: 1 });
    await expect(service.cancel('b1', { id: 'lib-1', role: Role.LIBRARIAN })).resolves.toBeDefined();
    expect(prisma.booking.updateMany).toHaveBeenCalled();
  });

  it('throws 403 for another patron and changes nothing', async () => {
    prisma.booking.findUnique.mockResolvedValue(booking);
    await expect(service.cancel('b1', { id: 'user-2', role: Role.PATRON })).rejects.toThrow(ForbiddenException);
    expect(prisma.booking.updateMany).not.toHaveBeenCalled();
  });

  it('throws 404 when the booking does not exist', async () => {
    prisma.booking.findUnique.mockResolvedValue(null);
    await expect(service.cancel('nope', { id: 'user-1', role: Role.PATRON })).rejects.toThrow(NotFoundException);
    expect(prisma.booking.updateMany).not.toHaveBeenCalled();
  });

  it('throws 409 when the booking is already cancelled', async () => {
    prisma.booking.findUnique.mockResolvedValue({ ...booking, status: BookingStatus.CANCELLED });
    prisma.booking.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.cancel('b1', { id: 'user-1', role: Role.PATRON })).rejects.toThrow(ConflictException);
  });
});

describe('BookingsController PATCH :id/cancel', () => {
  const proto = BookingsController.prototype as any;
  const guard = new RolesGuard(new Reflector());
  const contextFor = (user: unknown): ExecutionContext =>
    ({
      getHandler: () => proto.cancel,
      getClass: () => BookingsController,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  it('requires JwtAuthGuard and RolesGuard on the class', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, BookingsController)).toEqual([JwtAuthGuard, RolesGuard]);
  });

  it('allows PATRON and LIBRARIAN', () => {
    expect(Reflect.getMetadata(ROLES_KEY, proto.cancel)).toEqual([Role.PATRON, Role.LIBRARIAN]);
  });

  it('rejects a request with no authenticated user', () => {
    expect(guard.canActivate(contextFor(undefined))).toBe(false);
  });

  it('allows a PATRON and a LIBRARIAN through the guard', () => {
    expect(guard.canActivate(contextFor({ id: 'p1', role: Role.PATRON }))).toBe(true);
    expect(guard.canActivate(contextFor({ id: 'l1', role: Role.LIBRARIAN }))).toBe(true);
  });

  it('passes id and role from the token to the service', async () => {
    const service = { cancel: jest.fn<any>() };
    const controller = new BookingsController(service as any);
    await controller.cancel({ user: { id: 'user-from-token', role: Role.PATRON } }, 'b1');
    expect(service.cancel).toHaveBeenCalledWith('b1', { id: 'user-from-token', role: Role.PATRON });
  });
});
