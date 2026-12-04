import { jest } from '@jest/globals';
import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ReadingListService } from './reading-list.service';

function makePrisma() {
  return {
    book: { findUnique: jest.fn<any>() },
    readingListItem: {
      findMany: jest.fn<any>(),
      findUnique: jest.fn<any>(),
      create: jest.fn<any>(),
      delete: jest.fn<any>(),
    },
  };
}

describe('ReadingListService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: ReadingListService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ReadingListService(prisma as any);
  });

  describe('list', () => {
    it('returns the items for the user', async () => {
      prisma.readingListItem.findMany.mockResolvedValue([{ id: 'i1' }]);
      await expect(service.list('user-1')).resolves.toEqual([{ id: 'i1' }]);
    });

    it('filters by the caller userId, newest first', async () => {
      prisma.readingListItem.findMany.mockResolvedValue([]);
      await service.list('user-1');
      expect(prisma.readingListItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'user-1' }, orderBy: { createdAt: 'desc' } }),
      );
    });
  });

  describe('check', () => {
    it('returns saved true when the entry exists', async () => {
      prisma.readingListItem.findUnique.mockResolvedValue({ id: 'i1' });
      await expect(service.check('user-1', 'book-1')).resolves.toEqual({ bookId: 'book-1', saved: true });
    });

    it('returns saved false when it does not', async () => {
      prisma.readingListItem.findUnique.mockResolvedValue(null);
      await expect(service.check('user-1', 'book-1')).resolves.toEqual({ bookId: 'book-1', saved: false });
    });

    it('looks up by the caller userId and the bookId', async () => {
      prisma.readingListItem.findUnique.mockResolvedValue(null);
      await service.check('user-1', 'book-1');
      expect(prisma.readingListItem.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId_bookId: { userId: 'user-1', bookId: 'book-1' } } }),
      );
    });
  });

  describe('add', () => {
    it('adds the book for the given user', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 'book-1' });
      prisma.readingListItem.create.mockResolvedValue({ id: 'i1', userId: 'user-1', bookId: 'book-1' });
      await service.add('user-1', 'book-1');
      expect(prisma.readingListItem.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: { userId: 'user-1', bookId: 'book-1' } }),
      );
    });

    it('throws 404 when the book does not exist and creates nothing', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.add('user-1', 'nope')).rejects.toThrow(NotFoundException);
      expect(prisma.readingListItem.create).not.toHaveBeenCalled();
    });

    it('throws 409 when the book is already saved (P2002)', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 'book-1' });
      prisma.readingListItem.create.mockRejectedValue({ code: 'P2002' });
      await expect(service.add('user-1', 'book-1')).rejects.toThrow(ConflictException);
    });

    it('throws 401 when the token user no longer exists (P2003)', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 'book-1' });
      prisma.readingListItem.create.mockRejectedValue({ code: 'P2003' });
      await expect(service.add('ghost', 'book-1')).rejects.toThrow(UnauthorizedException);
    });

    it('rethrows unknown database errors', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 'book-1' });
      const boom = new Error('db down');
      prisma.readingListItem.create.mockRejectedValue(boom);
      await expect(service.add('user-1', 'book-1')).rejects.toBe(boom);
    });
  });

  describe('remove', () => {
    it('removes the entry and reports it', async () => {
      prisma.readingListItem.delete.mockResolvedValue({ id: 'i1' });
      await expect(service.remove('user-1', 'book-1')).resolves.toEqual({ bookId: 'book-1', removed: true });
    });

    it('throws 404 when the book is not on the list (P2025)', async () => {
      prisma.readingListItem.delete.mockRejectedValue({ code: 'P2025' });
      await expect(service.remove('user-1', 'book-1')).rejects.toThrow(NotFoundException);
    });

    it('deletes only by the caller userId and bookId', async () => {
      prisma.readingListItem.delete.mockResolvedValue({ id: 'i1' });
      await service.remove('user-1', 'book-1');
      expect(prisma.readingListItem.delete).toHaveBeenCalledWith({
        where: { userId_bookId: { userId: 'user-1', bookId: 'book-1' } },
      });
    });

    it('rethrows unknown database errors', async () => {
      const boom = new Error('db down');
      prisma.readingListItem.delete.mockRejectedValue(boom);
      await expect(service.remove('user-1', 'book-1')).rejects.toBe(boom);
    });
  });
});
