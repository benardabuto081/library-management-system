import { jest } from '@jest/globals';
import 'reflect-metadata';
import { BadRequestException, ConflictException, ExecutionContext, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { BookingStatus, Role } from '@prisma/client';
import { ROLES_KEY } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { CreateSpaceDto } from './dto/create-space.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';

function makePrisma() {
  return {
    space: {
      create: jest.fn<any>(),
      update: jest.fn<any>(),
      delete: jest.fn<any>(),
      findUnique: jest.fn<any>(),
    },
    booking: { count: jest.fn<any>() },
  };
}

describe('BookingsService space management', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: BookingsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new BookingsService(prisma as any);
  });

  describe('createSpace', () => {
    it('creates a space', async () => {
      prisma.space.create.mockResolvedValue({ id: 's1', name: 'Room A', capacity: 4 });
      await expect(service.createSpace({ name: 'Room A', capacity: 4 })).resolves.toMatchObject({ id: 's1' });
      expect(prisma.space.create).toHaveBeenCalledWith({ data: { name: 'Room A', capacity: 4 } });
    });

    it('throws 409 on a duplicate name (P2002)', async () => {
      prisma.space.create.mockRejectedValue({ code: 'P2002' });
      await expect(service.createSpace({ name: 'Room A' })).rejects.toThrow(ConflictException);
    });

    it('rethrows unknown errors', async () => {
      const boom = new Error('db down');
      prisma.space.create.mockRejectedValue(boom);
      await expect(service.createSpace({ name: 'Room A' })).rejects.toBe(boom);
    });
  });

  describe('updateSpace', () => {
    it('updates a space', async () => {
      prisma.space.update.mockResolvedValue({ id: 's1', capacity: 8 });
      await service.updateSpace('s1', { capacity: 8 });
      expect(prisma.space.update).toHaveBeenCalledWith({
        where: { id: 's1' },
        data: { name: undefined, capacity: 8 },
      });
    });

    it('throws 400 for an empty body without touching the database', async () => {
      await expect(service.updateSpace('s1', {})).rejects.toThrow(BadRequestException);
      expect(prisma.space.update).not.toHaveBeenCalled();
    });

    it('throws 404 when the space is missing (P2025)', async () => {
      prisma.space.update.mockRejectedValue({ code: 'P2025' });
      await expect(service.updateSpace('nope', { capacity: 2 })).rejects.toThrow(NotFoundException);
    });

    it('throws 409 on a duplicate name (P2002)', async () => {
      prisma.space.update.mockRejectedValue({ code: 'P2002' });
      await expect(service.updateSpace('s1', { name: 'Taken' })).rejects.toThrow(ConflictException);
    });
  });

  describe('deleteSpace', () => {
    it('deletes a space with no confirmed bookings', async () => {
      prisma.space.findUnique.mockResolvedValue({ id: 's1' });
      prisma.booking.count.mockResolvedValue(0);
      prisma.space.delete.mockResolvedValue({ id: 's1' });
      await expect(service.deleteSpace('s1')).resolves.toEqual({ id: 's1', deleted: true });
      expect(prisma.booking.count).toHaveBeenCalledWith({
        where: { spaceId: 's1', status: BookingStatus.CONFIRMED },
      });
    });

    it('throws 404 when the space is missing', async () => {
      prisma.space.findUnique.mockResolvedValue(null);
      await expect(service.deleteSpace('nope')).rejects.toThrow(NotFoundException);
      expect(prisma.space.delete).not.toHaveBeenCalled();
    });

    it('throws 409 and deletes nothing when confirmed bookings exist', async () => {
      prisma.space.findUnique.mockResolvedValue({ id: 's1' });
      prisma.booking.count.mockResolvedValue(2);
      await expect(service.deleteSpace('s1')).rejects.toThrow(ConflictException);
      expect(prisma.space.delete).not.toHaveBeenCalled();
    });

    it('throws 404 when the space vanishes during the delete (P2025)', async () => {
      prisma.space.findUnique.mockResolvedValue({ id: 's1' });
      prisma.booking.count.mockResolvedValue(0);
      prisma.space.delete.mockRejectedValue({ code: 'P2025' });
      await expect(service.deleteSpace('s1')).rejects.toThrow(NotFoundException);
    });

    it('rethrows unknown errors', async () => {
      prisma.space.findUnique.mockResolvedValue({ id: 's1' });
      prisma.booking.count.mockResolvedValue(0);
      const boom = new Error('db down');
      prisma.space.delete.mockRejectedValue(boom);
      await expect(service.deleteSpace('s1')).rejects.toBe(boom);
    });
  });
});

describe('BookingsController space routes', () => {
  const proto = BookingsController.prototype as any;
  const guard = new RolesGuard(new Reflector());
  const contextFor = (name: string, user: unknown): ExecutionContext =>
    ({
      getHandler: () => proto[name],
      getClass: () => BookingsController,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  it.each(['createSpace', 'updateSpace', 'deleteSpace'])('%s is LIBRARIAN only', (name) => {
    expect(Reflect.getMetadata(ROLES_KEY, proto[name])).toEqual([Role.LIBRARIAN]);
  });

  it('listSpaces has no role restriction', () => {
    expect(Reflect.getMetadata(ROLES_KEY, proto.listSpaces)).toBeUndefined();
  });

  it.each(['createSpace', 'updateSpace', 'deleteSpace'])('rejects a PATRON on %s', (name) => {
    expect(guard.canActivate(contextFor(name, { id: 'p1', role: Role.PATRON }))).toBe(false);
  });

  it.each(['createSpace', 'updateSpace', 'deleteSpace'])('rejects a missing user on %s', (name) => {
    expect(guard.canActivate(contextFor(name, undefined))).toBe(false);
  });

  it.each(['createSpace', 'updateSpace', 'deleteSpace'])('allows a LIBRARIAN on %s', (name) => {
    expect(guard.canActivate(contextFor(name, { id: 'l1', role: Role.LIBRARIAN }))).toBe(true);
  });

  it('passes the id and body to the service', async () => {
    const service = { updateSpace: jest.fn<any>(), deleteSpace: jest.fn<any>() };
    const controller = new BookingsController(service as any);
    await controller.updateSpace('s1', { capacity: 3 });
    await controller.deleteSpace('s1');
    expect(service.updateSpace).toHaveBeenCalledWith('s1', { capacity: 3 });
    expect(service.deleteSpace).toHaveBeenCalledWith('s1');
  });
});

describe('Space DTO validation', () => {
  const errors = async (cls: any, body: object) => validate(plainToInstance(cls, body) as object);

  it.each([{}, { name: '' }, { name: '   ' }, { name: 'x'.repeat(101) }, { name: 'A', capacity: 0 }, { name: 'A', capacity: 501 }, { name: 'A', capacity: 2.5 }])(
    'rejects %p on create',
    async (body) => {
      expect((await errors(CreateSpaceDto, body)).length).toBeGreaterThan(0);
    },
  );

  it('accepts a valid body and trims the name', async () => {
    const dto = plainToInstance(CreateSpaceDto, { name: '  Room A  ', capacity: 6 });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.name).toBe('Room A');
  });

  it('accepts an update with only a capacity', async () => {
    expect(await errors(UpdateSpaceDto, { capacity: 5 })).toHaveLength(0);
  });

  it.each([{ name: '' }, { capacity: 0 }, { capacity: 501 }])('rejects %p on update', async (body) => {
    expect((await errors(UpdateSpaceDto, body)).length).toBeGreaterThan(0);
  });
});
