import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ReviewsService } from './reviews.service';

function makePrisma() {
  return {
    book: { findUnique: jest.fn<any>() },
    review: {
      aggregate: jest.fn<any>(),
      findMany: jest.fn<any>(),
      findUnique: jest.fn<any>(),
      create: jest.fn<any>(),
      update: jest.fn<any>(),
      delete: jest.fn<any>(),
    },
  };
}

describe('ReviewsService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: ReviewsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ReviewsService(prisma as any);
  });

  const bookExists = () => prisma.book.findUnique.mockResolvedValue({ id: 'book-1' });
  const bookMissing = () => prisma.book.findUnique.mockResolvedValue(null);
  const review = (userId = 'user-1') => ({ id: 'rev-1', userId, bookId: 'book-1', rating: 4, comment: 'ok' });

  describe('listForBook', () => {
    it('returns rounded average, count and reviews', async () => {
      bookExists();
      prisma.review.aggregate.mockResolvedValue({ _avg: { rating: 4.3333 }, _count: { _all: 3 } });
      prisma.review.findMany.mockResolvedValue([review()]);
      const result = await service.listForBook('book-1', {});
      expect(result.averageRating).toBe(4.3);
      expect(result.reviewCount).toBe(3);
      expect(result.reviews).toHaveLength(1);
      expect(result.meta).toEqual({ total: 3, page: 1, limit: 10, totalPages: 1 });
    });

    it('returns average 0 when there are no reviews', async () => {
      bookExists();
      prisma.review.aggregate.mockResolvedValue({ _avg: { rating: null }, _count: { _all: 0 } });
      prisma.review.findMany.mockResolvedValue([]);
      const result = await service.listForBook('book-1', {});
      expect(result.averageRating).toBe(0);
      expect(result.reviewCount).toBe(0);
      expect(result.reviews).toEqual([]);
    });

    it('applies pagination', async () => {
      bookExists();
      prisma.review.aggregate.mockResolvedValue({ _avg: { rating: 5 }, _count: { _all: 25 } });
      prisma.review.findMany.mockResolvedValue([]);
      const result = await service.listForBook('book-1', { page: 3, limit: 5 });
      expect(prisma.review.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 5, where: { bookId: 'book-1' } }),
      );
      expect(result.meta.totalPages).toBe(5);
    });

    it('throws 404 when the book does not exist', async () => {
      bookMissing();
      await expect(service.listForBook('nope', {})).rejects.toThrow(NotFoundException);
      expect(prisma.review.findMany).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('creates a review for the given user and book', async () => {
      bookExists();
      prisma.review.create.mockResolvedValue(review());
      await service.create('book-1', 'user-1', { rating: 4, comment: 'ok' });
      expect(prisma.review.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { bookId: 'book-1', userId: 'user-1', rating: 4, comment: 'ok' },
        }),
      );
    });

    it('throws 404 when the book does not exist', async () => {
      bookMissing();
      await expect(service.create('nope', 'user-1', { rating: 5 })).rejects.toThrow(NotFoundException);
      expect(prisma.review.create).not.toHaveBeenCalled();
    });

    it('throws 409 on a duplicate review (P2002)', async () => {
      bookExists();
      prisma.review.create.mockRejectedValue({ code: 'P2002' });
      await expect(service.create('book-1', 'user-1', { rating: 5 })).rejects.toThrow(ConflictException);
    });

    it('throws 401 when the token user no longer exists (P2003)', async () => {
      bookExists();
      prisma.review.create.mockRejectedValue({ code: 'P2003' });
      await expect(service.create('book-1', 'ghost', { rating: 5 })).rejects.toThrow(UnauthorizedException);
    });

    it('throws 404 when the book was deleted during creation (P2003)', async () => {
      prisma.book.findUnique.mockResolvedValueOnce({ id: 'book-1' }).mockResolvedValueOnce(null);
      prisma.review.create.mockRejectedValue({ code: 'P2003' });
      await expect(service.create('book-1', 'user-1', { rating: 5 })).rejects.toThrow(NotFoundException);
    });

    it('rethrows unknown database errors', async () => {
      bookExists();
      const boom = new Error('db down');
      prisma.review.create.mockRejectedValue(boom);
      await expect(service.create('book-1', 'user-1', { rating: 5 })).rejects.toBe(boom);
    });
  });

  describe('findOne', () => {
    it('returns the review', async () => {
      prisma.review.findUnique.mockResolvedValue(review());
      await expect(service.findOne('rev-1')).resolves.toMatchObject({ id: 'rev-1' });
    });

    it('throws 404 when missing', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      await expect(service.findOne('nope')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('lets the author update', async () => {
      prisma.review.findUnique.mockResolvedValue(review('user-1'));
      prisma.review.update.mockResolvedValue({ ...review('user-1'), rating: 2 });
      const result = await service.update('rev-1', 'user-1', { rating: 2 });
      expect(result.rating).toBe(2);
      expect(prisma.review.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'rev-1' }, data: { rating: 2, comment: undefined } }),
      );
    });

    it('throws 403 for a non-author and does not update', async () => {
      prisma.review.findUnique.mockResolvedValue(review('user-1'));
      await expect(service.update('rev-1', 'user-2', { rating: 1 })).rejects.toThrow(ForbiddenException);
      expect(prisma.review.update).not.toHaveBeenCalled();
    });

    it('throws 400 for an empty body', async () => {
      await expect(service.update('rev-1', 'user-1', {})).rejects.toThrow(BadRequestException);
      expect(prisma.review.findUnique).not.toHaveBeenCalled();
    });

    it('throws 404 when the review is missing', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      await expect(service.update('nope', 'user-1', { rating: 3 })).rejects.toThrow(NotFoundException);
    });

    it('throws 404 when the review vanishes during the update (P2025)', async () => {
      prisma.review.findUnique.mockResolvedValue(review('user-1'));
      prisma.review.update.mockRejectedValue({ code: 'P2025' });
      await expect(service.update('rev-1', 'user-1', { rating: 3 })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('lets the author delete', async () => {
      prisma.review.findUnique.mockResolvedValue(review('user-1'));
      prisma.review.delete.mockResolvedValue(review('user-1'));
      await expect(service.remove('rev-1', { id: 'user-1', role: Role.PATRON })).resolves.toEqual({
        id: 'rev-1',
        deleted: true,
      });
    });

    it('lets a librarian delete someone else review', async () => {
      prisma.review.findUnique.mockResolvedValue(review('user-1'));
      prisma.review.delete.mockResolvedValue(review('user-1'));
      await expect(service.remove('rev-1', { id: 'lib-1', role: Role.LIBRARIAN })).resolves.toMatchObject({
        deleted: true,
      });
    });

    it('throws 403 for another patron and does not delete', async () => {
      prisma.review.findUnique.mockResolvedValue(review('user-1'));
      await expect(service.remove('rev-1', { id: 'user-2', role: Role.PATRON })).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.review.delete).not.toHaveBeenCalled();
    });

    it('throws 404 when the review is missing', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      await expect(service.remove('nope', { id: 'user-1', role: Role.PATRON })).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
