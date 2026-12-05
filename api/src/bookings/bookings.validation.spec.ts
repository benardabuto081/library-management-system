import { jest } from '@jest/globals';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { checkSlot, isRealDate, libraryNow } from './booking-time';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

// 09:00 UTC is 12:00 in Nairobi (UTC+3).
const NOW = new Date('2026-12-10T09:00:00Z');

describe('isRealDate', () => {
  it('accepts a real date', () => {
    expect(isRealDate('2026-12-10')).toBe(true);
  });

  it.each(['2026-02-31', '2026-13-01', '10-12-2026', '2026-12-10T09:00:00Z', '', 'banana'])('rejects %p', (v) => {
    expect(isRealDate(v)).toBe(false);
  });
});

describe('libraryNow', () => {
  it('converts UTC to Nairobi time', () => {
    expect(libraryNow(NOW)).toEqual({ date: '2026-12-10', time: '12:00' });
  });

  it('rolls over to the next day after 21:00 UTC', () => {
    expect(libraryNow(new Date('2026-12-10T22:00:00Z'))).toEqual({ date: '2026-12-11', time: '01:00' });
  });
});

describe('checkSlot', () => {
  it('rejects end equal to start', () => {
    expect(checkSlot('2026-12-11', '10:00', '10:00', NOW)).toMatch(/after/);
  });

  it('rejects end before start', () => {
    expect(checkSlot('2026-12-11', '11:00', '10:00', NOW)).toMatch(/after/);
  });

  it('rejects a past date', () => {
    expect(checkSlot('2026-12-09', '10:00', '11:00', NOW)).toMatch(/past/);
  });

  it('rejects a start time that has already passed today', () => {
    expect(checkSlot('2026-12-10', '11:00', '13:00', NOW)).toMatch(/already started/);
  });

  it('rejects a start time equal to now today', () => {
    expect(checkSlot('2026-12-10', '12:00', '13:00', NOW)).toMatch(/already started/);
  });

  it('accepts a later start today', () => {
    expect(checkSlot('2026-12-10', '12:01', '13:00', NOW)).toBeNull();
  });

  it('accepts a future date', () => {
    expect(checkSlot('2026-12-11', '08:00', '09:00', NOW)).toBeNull();
  });

  it('treats the date after 21:00 UTC as the next Nairobi day', () => {
    const late = new Date('2026-12-10T22:00:00Z');
    expect(checkSlot('2026-12-10', '08:00', '09:00', late)).toMatch(/past/);
  });
});

describe('CreateBookingDto validation', () => {
  const base = { spaceId: '3f2b8c1e-5d4a-4b6e-9a7c-1e2d3f4a5b6c', date: '2026-12-11', startTime: '09:00', endTime: '10:00' };
  const errors = async (body: object) => validate(plainToInstance(CreateBookingDto, body) as object);

  it('accepts a valid body', async () => {
    expect(await errors(base)).toHaveLength(0);
  });

  it.each(['9:00', '24:00', '12:60', 'abc', '09:00:00', ''])('rejects startTime %p', async (startTime) => {
    expect((await errors({ ...base, startTime })).length).toBeGreaterThan(0);
  });

  it.each(['9:00', '25:00', 'abc'])('rejects endTime %p', async (endTime) => {
    expect((await errors({ ...base, endTime })).length).toBeGreaterThan(0);
  });

  it.each(['2026-02-31', '10-12-2026', '2026-12-11T09:00:00Z', 'banana'])('rejects date %p', async (date) => {
    expect((await errors({ ...base, date })).length).toBeGreaterThan(0);
  });
});

describe('BookingsService.create', () => {
  const dto = { spaceId: 's1', date: '2026-12-11', startTime: '09:00', endTime: '10:00' };
  let prisma: any;
  let tx: any;
  let service: BookingsService;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
    tx = { booking: { findFirst: jest.fn<any>(), create: jest.fn<any>() } };
    prisma = {
      space: { findUnique: jest.fn<any>() },
      $transaction: jest.fn<any>(async (fn: any) => fn(tx)),
    };
    prisma.space.findUnique.mockResolvedValue({ id: 's1' });
    tx.booking.findFirst.mockResolvedValue(null);
    tx.booking.create.mockResolvedValue({ id: 'b1' });
    service = new BookingsService(prisma);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('creates a booking inside a serializable transaction, with the date at midnight UTC', async () => {
    await expect(service.create('user-1', dto)).resolves.toEqual({ id: 'b1' });
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' });
    expect(tx.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1', date: new Date('2026-12-11T00:00:00Z') }),
      }),
    );
  });

  it('throws 400 for a past date and starts no transaction', async () => {
    await expect(service.create('user-1', { ...dto, date: '2026-12-09' })).rejects.toThrow(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('throws 404 for a missing space', async () => {
    prisma.space.findUnique.mockResolvedValue(null);
    await expect(service.create('user-1', dto)).rejects.toThrow(NotFoundException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('throws 409 and creates nothing on an overlap', async () => {
    tx.booking.findFirst.mockResolvedValue({ id: 'other' });
    await expect(service.create('user-1', dto)).rejects.toThrow(ConflictException);
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('checks overlap only against CONFIRMED bookings of the same space and date', async () => {
    await service.create('user-1', dto);
    expect(tx.booking.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          spaceId: 's1',
          date: new Date('2026-12-11T00:00:00Z'),
          status: 'CONFIRMED',
          startTime: { lt: '10:00' },
          endTime: { gt: '09:00' },
        },
      }),
    );
  });

  it('throws 409 when the database aborts a simultaneous booking (P2034)', async () => {
    prisma.$transaction.mockRejectedValue({ code: 'P2034' });
    await expect(service.create('user-1', dto)).rejects.toThrow(ConflictException);
  });

  it('rethrows unknown database errors', async () => {
    const boom = new Error('db down');
    prisma.$transaction.mockRejectedValue(boom);
    await expect(service.create('user-1', dto)).rejects.toBe(boom);
  });
});
