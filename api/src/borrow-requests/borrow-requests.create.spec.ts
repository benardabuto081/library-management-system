import { jest } from '@jest/globals';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { BorrowRequestsService } from './borrow-requests.service';

function makePrisma() {
  return {
    book: { findUnique: jest.fn<any>() },
    borrowRequest: { findFirst: jest.fn<any>(), create: jest.fn<any>() },
  };
}

describe('BorrowRequestsService.create', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: BorrowRequestsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new BorrowRequestsService(prisma as any);
    prisma.book.findUnique.mockResolvedValue({ id: 'book-1', availableCopies: 2 });
    prisma.borrowRequest.findFirst.mockResolvedValue(null);
    prisma.borrowRequest.create.mockResolvedValue({ id: 'r1' });
  });

  it('creates a request when the patron has no active request for the book', async () => {
    await expect(service.create('user-1', { bookId: 'book-1' })).resolves.toEqual({ id: 'r1' });
    expect(prisma.borrowRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userId: 'user-1', bookId: 'book-1' }) }),
    );
  });

  it('throws 409 and creates nothing when an active request exists', async () => {
    prisma.borrowRequest.findFirst.mockResolvedValue({ id: 'existing' });
    await expect(service.create('user-1', { bookId: 'book-1' })).rejects.toThrow(ConflictException);
    expect(prisma.borrowRequest.create).not.toHaveBeenCalled();
  });

  it('only treats PENDING and APPROVED as active, scoped to this user and book', async () => {
    await service.create('user-1', { bookId: 'book-1' });
    expect(prisma.borrowRequest.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'user-1',
          bookId: 'book-1',
          status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
        },
      }),
    );
  });

  it('still throws 404 for a missing book', async () => {
    prisma.book.findUnique.mockResolvedValue(null);
    await expect(service.create('user-1', { bookId: 'nope' })).rejects.toThrow(NotFoundException);
  });

  it('still throws 400 when no copies are available', async () => {
    prisma.book.findUnique.mockResolvedValue({ id: 'book-1', availableCopies: 0 });
    await expect(service.create('user-1', { bookId: 'book-1' })).rejects.toThrow(BadRequestException);
    expect(prisma.borrowRequest.findFirst).not.toHaveBeenCalled();
  });
});
