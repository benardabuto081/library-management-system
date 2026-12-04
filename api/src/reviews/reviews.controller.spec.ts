import { jest } from '@jest/globals';
import 'reflect-metadata';
import { ExecutionContext } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ROLES_KEY } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateReviewDto } from './dto/create-review.dto';
import { ListReviewsQueryDto } from './dto/list-reviews-query.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewsController } from './reviews.controller';

const proto = ReviewsController.prototype as any;
const guardsOf = (name: string) => Reflect.getMetadata(GUARDS_METADATA, proto[name]) as unknown[] | undefined;
const rolesOf = (name: string) => Reflect.getMetadata(ROLES_KEY, proto[name]) as Role[] | undefined;

function contextFor(handlerName: string, user: unknown): ExecutionContext {
  return {
    getHandler: () => proto[handlerName],
    getClass: () => ReviewsController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('ReviewsController access rules', () => {
  it('keeps the two GET routes public', () => {
    expect(guardsOf('listForBook')).toBeUndefined();
    expect(guardsOf('findOne')).toBeUndefined();
  });

  it.each(['create', 'update', 'remove'])('%s requires JwtAuthGuard and RolesGuard', (name) => {
    expect(guardsOf(name)).toEqual([JwtAuthGuard, RolesGuard]);
  });

  it('allows only PATRON to create and update', () => {
    expect(rolesOf('create')).toEqual([Role.PATRON]);
    expect(rolesOf('update')).toEqual([Role.PATRON]);
  });

  it('allows PATRON and LIBRARIAN to delete', () => {
    expect(rolesOf('remove')).toEqual([Role.PATRON, Role.LIBRARIAN]);
  });

  describe('RolesGuard on these routes', () => {
    const guard = new RolesGuard(new Reflector());

    it('rejects a LIBRARIAN trying to create a review', () => {
      expect(guard.canActivate(contextFor('create', { id: 'l1', role: Role.LIBRARIAN }))).toBe(false);
    });

    it('rejects a request with no authenticated user', () => {
      expect(guard.canActivate(contextFor('create', undefined))).toBe(false);
    });

    it('allows a PATRON to create a review', () => {
      expect(guard.canActivate(contextFor('create', { id: 'p1', role: Role.PATRON }))).toBe(true);
    });

    it('allows a LIBRARIAN to delete a review', () => {
      expect(guard.canActivate(contextFor('remove', { id: 'l1', role: Role.LIBRARIAN }))).toBe(true);
    });
  });
});

describe('ReviewsController delegation', () => {
  const service = {
    listForBook: jest.fn<any>(),
    create: jest.fn<any>(),
    findOne: jest.fn<any>(),
    update: jest.fn<any>(),
    remove: jest.fn<any>(),
  };
  const controller = new ReviewsController(service as any);
  const req = { user: { id: 'user-from-token', role: Role.PATRON } };

  it('uses the user id from the token when creating', async () => {
    await controller.create(req, 'book-1', { rating: 5 });
    expect(service.create).toHaveBeenCalledWith('book-1', 'user-from-token', { rating: 5 });
  });

  it('uses the user id from the token when updating', async () => {
    await controller.update(req, 'rev-1', { rating: 2 });
    expect(service.update).toHaveBeenCalledWith('rev-1', 'user-from-token', { rating: 2 });
  });

  it('passes id and role from the token when deleting', async () => {
    await controller.remove(req, 'rev-1');
    expect(service.remove).toHaveBeenCalledWith('rev-1', { id: 'user-from-token', role: Role.PATRON });
  });
});

describe('Review DTO validation', () => {
  const errorsFor = async (cls: any, body: object) => validate(plainToInstance(cls, body) as object);

  it.each([0, 6, 3.5, -1, 'five'])('rejects rating %p on create', async (rating) => {
    expect((await errorsFor(CreateReviewDto, { rating })).length).toBeGreaterThan(0);
  });

  it.each([1, 3, 5])('accepts rating %p on create', async (rating) => {
    expect(await errorsFor(CreateReviewDto, { rating })).toHaveLength(0);
  });

  it('rejects a missing rating on create', async () => {
    expect((await errorsFor(CreateReviewDto, { comment: 'hi' })).length).toBeGreaterThan(0);
  });

  it('rejects a comment longer than 2000 characters', async () => {
    const errors = await errorsFor(CreateReviewDto, { rating: 4, comment: 'x'.repeat(2001) });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects an out-of-range rating on update', async () => {
    expect((await errorsFor(UpdateReviewDto, { rating: 9 })).length).toBeGreaterThan(0);
  });

  it('converts and validates pagination query values', async () => {
    const ok = plainToInstance(ListReviewsQueryDto, { page: '2', limit: '20' });
    expect(await validate(ok)).toHaveLength(0);
    expect(ok.page).toBe(2);
    expect((await errorsFor(ListReviewsQueryDto, { limit: '500' })).length).toBeGreaterThan(0);
    expect((await errorsFor(ListReviewsQueryDto, { page: '0' })).length).toBeGreaterThan(0);
  });
});
