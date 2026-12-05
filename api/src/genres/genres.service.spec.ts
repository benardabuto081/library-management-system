import { jest } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { GenresService } from './genres.service';

function makePrisma() {
  return {
    genre: {
      findUnique: jest.fn<any>(),
      delete: jest.fn<any>(),
    },
  };
}

describe('GenresService.remove', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: GenresService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new GenresService(prisma as any);
  });

  it('deletes a genre that has no books', async () => {
    prisma.genre.findUnique.mockResolvedValue({ id: 'g1', books: [] });
    prisma.genre.delete.mockResolvedValue({ id: 'g1' });
    await expect(service.remove('g1')).resolves.toEqual({ id: 'g1' });
    expect(prisma.genre.delete).toHaveBeenCalledWith({ where: { id: 'g1' } });
  });

  it('throws 409 and deletes nothing when the genre still has books', async () => {
    prisma.genre.findUnique.mockResolvedValue({ id: 'g1', books: [{ id: 'b1' }] });
    await expect(service.remove('g1')).rejects.toThrow(ConflictException);
    expect(prisma.genre.delete).not.toHaveBeenCalled();
  });

  it('throws 404 when the genre does not exist', async () => {
    prisma.genre.findUnique.mockResolvedValue(null);
    await expect(service.remove('nope')).rejects.toThrow(NotFoundException);
    expect(prisma.genre.delete).not.toHaveBeenCalled();
  });

  it('throws 409 when a book appears during the delete (P2003)', async () => {
    prisma.genre.findUnique.mockResolvedValue({ id: 'g1', books: [] });
    prisma.genre.delete.mockRejectedValue({ code: 'P2003' });
    await expect(service.remove('g1')).rejects.toThrow(ConflictException);
  });

  it('throws 404 when the genre vanishes during the delete (P2025)', async () => {
    prisma.genre.findUnique.mockResolvedValue({ id: 'g1', books: [] });
    prisma.genre.delete.mockRejectedValue({ code: 'P2025' });
    await expect(service.remove('g1')).rejects.toThrow(NotFoundException);
  });

  it('rethrows unknown database errors', async () => {
    prisma.genre.findUnique.mockResolvedValue({ id: 'g1', books: [] });
    const boom = new Error('db down');
    prisma.genre.delete.mockRejectedValue(boom);
    await expect(service.remove('g1')).rejects.toBe(boom);
  });
});
