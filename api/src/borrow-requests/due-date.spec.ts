import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { checkDueDate, parseDueDate } from './due-date';
import { BorrowRequestsService } from './borrow-requests.service';

// Cap = NOW + 60 days = 2027-02-08T09:00:00Z.
const NOW = new Date('2026-12-10T09:00:00Z');

describe('parseDueDate', () => {
  it('reads a date-only value as the end of that day in UTC', () => {
    expect(parseDueDate('2026-12-25')?.toISOString()).toBe('2026-12-25T23:59:59.000Z');
  });

  it('reads a full ISO timestamp', () => {
    expect(parseDueDate('2026-12-25T10:00:00Z')?.toISOString()).toBe('2026-12-25T10:00:00.000Z');
  });

  it.each(['2026-02-31', 'banana', '12/25/2026', '', '2026-12-25T10:00:00', '2026-12-25 10:00'])(
    'returns null for %p',
    (v) => {
      expect(parseDueDate(v)).toBeNull();
    },
  );
});

describe('checkDueDate', () => {
  it('accepts today as a date-only value, because the end of today is still ahead', () => {
    expect(checkDueDate('2026-12-10', NOW)).toBeNull();
  });

  it('rejects yesterday', () => {
    expect(checkDueDate('2026-12-09', NOW)).toMatch(/future/);
  });

  it('rejects exactly now and accepts one second ahead', () => {
    expect(checkDueDate('2026-12-10T09:00:00Z', NOW)).toMatch(/future/);
    expect(checkDueDate('2026-12-10T09:00:01Z', NOW)).toBeNull();
  });

  it('accepts exactly the cap and rejects one second past it', () => {
    expect(checkDueDate('2027-02-08T09:00:00Z', NOW)).toBeNull();
    expect(checkDueDate('2027-02-08T09:00:01Z', NOW)).toMatch(/60 days/);
  });

  it('applies the cap to date-only values (end of day)', () => {
    expect(checkDueDate('2027-02-07', NOW)).toBeNull();
    expect(checkDueDate('2027-02-08', NOW)).toMatch(/60 days/);
  });

  it('rejects an invalid date with a format message', () => {
    expect(checkDueDate('banana', NOW)).toMatch(/valid ISO date/);
  });
});

describe('BorrowRequestsService.create dueDate handling', () => {
  let prisma: any;
  let service: BorrowRequestsService;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
    prisma = {
      book: { findUnique: jest.fn<any>() },
      borrowRequest: { findFirst: jest.fn<any>(), create: jest.fn<any>() },
    };
    prisma.book.findUnique.mockResolvedValue({ id: 'b1', availableCopies: 2 });
    prisma.borrowRequest.findFirst.mockResolvedValue(null);
    prisma.borrowRequest.create.mockResolvedValue({ id: 'r1' });
    service = new BorrowRequestsService(prisma);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('still throws 404 for a missing book before looking at the date', async () => {
    prisma.book.findUnique.mockResolvedValue(null);
    await expect(service.create('u1', { bookId: 'nope', dueDate: 'banana' })).rejects.toThrow(NotFoundException);
  });

  it.each(['banana', '2026-12-09', '2027-03-01', ''])('rejects dueDate %p with 400 and creates nothing', async (dueDate) => {
    await expect(service.create('u1', { bookId: 'b1', dueDate })).rejects.toThrow(BadRequestException);
    expect(prisma.borrowRequest.findFirst).not.toHaveBeenCalled();
    expect(prisma.borrowRequest.create).not.toHaveBeenCalled();
  });

  it('stores a valid dueDate as parsed', async () => {
    await service.create('u1', { bookId: 'b1', dueDate: '2026-12-25' });
    expect(prisma.borrowRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { userId: 'u1', bookId: 'b1', dueDate: new Date('2026-12-25T23:59:59Z') },
      }),
    );
  });

  it('uses now plus 14 days when no dueDate is given', async () => {
    await service.create('u1', { bookId: 'b1' });
    expect(prisma.borrowRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { userId: 'u1', bookId: 'b1', dueDate: new Date('2026-12-24T09:00:00Z') },
      }),
    );
  });
});
