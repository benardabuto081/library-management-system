import { jest } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { BorrowRequestsService } from './borrow-requests.service';

function makePrisma() {
  const tx = {
    borrowRequest: { updateMany: jest.fn<any>(), findUnique: jest.fn<any>() },
    book: { updateMany: jest.fn<any>(), update: jest.fn<any>() },
  };
  const prisma = {
    borrowRequest: { findUnique: jest.fn<any>() },
    $transaction: jest.fn<any>(async (fn: any) => fn(tx)),
  };
  return { prisma, tx };
}

const due = new Date('2020-01-01T00:00:00Z');
const request = (status: BorrowStatus) => ({ id: 'r1', bookId: 'b1', status, dueDate: due, returnDate: null, fineAmount: 0 });

describe('BorrowRequestsService.updateStatus', () => {
  let prisma: ReturnType<typeof makePrisma>['prisma'];
  let tx: ReturnType<typeof makePrisma>['tx'];
  let service: BorrowRequestsService;

  beforeEach(() => {
    ({ prisma, tx } = makePrisma());
    service = new BorrowRequestsService(prisma as any);
    tx.borrowRequest.updateMany.mockResolvedValue({ count: 1 });
    tx.book.updateMany.mockResolvedValue({ count: 1 });
    tx.book.update.mockResolvedValue({});
    tx.borrowRequest.findUnique.mockResolvedValue({ id: 'r1' });
  });

  it('throws 404 for a missing request and starts no transaction', async () => {
    prisma.borrowRequest.findUnique.mockResolvedValue(null);
    await expect(service.updateStatus('nope', { status: BorrowStatus.APPROVED })).rejects.toThrow(NotFoundException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('approves a PENDING request and decrements stock only where copies > 0', async () => {
    prisma.borrowRequest.findUnique.mockResolvedValue(request(BorrowStatus.PENDING));
    await service.updateStatus('r1', { status: BorrowStatus.APPROVED });
    expect(tx.borrowRequest.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'r1', status: BorrowStatus.PENDING } }),
    );
    expect(tx.book.updateMany).toHaveBeenCalledWith({
      where: { id: 'b1', availableCopies: { gt: 0 } },
      data: { availableCopies: { decrement: 1 } },
    });
  });

  it('rejects a PENDING request without touching stock', async () => {
    prisma.borrowRequest.findUnique.mockResolvedValue(request(BorrowStatus.PENDING));
    await service.updateStatus('r1', { status: BorrowStatus.REJECTED });
    expect(tx.book.updateMany).not.toHaveBeenCalled();
    expect(tx.book.update).not.toHaveBeenCalled();
  });

  it('returns an APPROVED request: stock +1, returnDate set, fine calculated', async () => {
    prisma.borrowRequest.findUnique.mockResolvedValue(request(BorrowStatus.APPROVED));
    await service.updateStatus('r1', { status: BorrowStatus.RETURNED, ratePerDay: 2 });
    const data = tx.borrowRequest.updateMany.mock.calls[0][0].data;
    expect(data.status).toBe(BorrowStatus.RETURNED);
    expect(data.returnDate).toBeInstanceOf(Date);
    expect(data.fineAmount).toBeGreaterThan(0);
    expect(tx.book.update).toHaveBeenCalledWith({ where: { id: 'b1' }, data: { availableCopies: { increment: 1 } } });
  });

  it.each([
    [BorrowStatus.PENDING, BorrowStatus.RETURNED],
    [BorrowStatus.APPROVED, BorrowStatus.APPROVED],
    [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
    [BorrowStatus.RETURNED, BorrowStatus.APPROVED],
    [BorrowStatus.RETURNED, BorrowStatus.RETURNED],
    [BorrowStatus.REJECTED, BorrowStatus.APPROVED],
  ])('rejects %s -> %s with 409 and starts no transaction', async (from, to) => {
    prisma.borrowRequest.findUnique.mockResolvedValue(request(from));
    await expect(service.updateStatus('r1', { status: to })).rejects.toThrow(ConflictException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('throws 409 and leaves stock alone when someone else changed the request first', async () => {
    prisma.borrowRequest.findUnique.mockResolvedValue(request(BorrowStatus.PENDING));
    tx.borrowRequest.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.updateStatus('r1', { status: BorrowStatus.APPROVED })).rejects.toThrow(ConflictException);
    expect(tx.book.updateMany).not.toHaveBeenCalled();
  });

  it('throws 409 inside the transaction when no copies are left, so it rolls back', async () => {
    prisma.borrowRequest.findUnique.mockResolvedValue(request(BorrowStatus.PENDING));
    tx.book.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.updateStatus('r1', { status: BorrowStatus.APPROVED })).rejects.toThrow(ConflictException);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});
