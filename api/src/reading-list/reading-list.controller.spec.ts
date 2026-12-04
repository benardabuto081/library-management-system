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
import { AddToReadingListDto } from './dto/add-to-reading-list.dto';
import { ReadingListController } from './reading-list.controller';

const proto = ReadingListController.prototype as any;

function contextFor(handlerName: string, user: unknown): ExecutionContext {
  return {
    getHandler: () => proto[handlerName],
    getClass: () => ReadingListController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('ReadingListController access rules', () => {
  it('requires JwtAuthGuard and RolesGuard on the whole class', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, ReadingListController)).toEqual([JwtAuthGuard, RolesGuard]);
  });

  it.each(['list', 'check', 'add', 'remove'])('%s has no role restriction', (name) => {
    expect(Reflect.getMetadata(ROLES_KEY, proto[name])).toBeUndefined();
  });

  describe('RolesGuard on these routes', () => {
    const guard = new RolesGuard(new Reflector());

    it('allows a PATRON', () => {
      expect(guard.canActivate(contextFor('list', { id: 'p1', role: Role.PATRON }))).toBe(true);
    });

    it('allows a LIBRARIAN to use their own list', () => {
      expect(guard.canActivate(contextFor('add', { id: 'l1', role: Role.LIBRARIAN }))).toBe(true);
    });
  });
});

describe('ReadingListController delegation', () => {
  const service = {
    list: jest.fn<any>(),
    check: jest.fn<any>(),
    add: jest.fn<any>(),
    remove: jest.fn<any>(),
  };
  const controller = new ReadingListController(service as any);
  const req = { user: { id: 'user-from-token', role: Role.PATRON } };

  it('lists using the user id from the token', async () => {
    await controller.list(req);
    expect(service.list).toHaveBeenCalledWith('user-from-token');
  });

  it('checks using the user id from the token', async () => {
    await controller.check(req, 'book-1');
    expect(service.check).toHaveBeenCalledWith('user-from-token', 'book-1');
  });

  it('adds using the user id from the token and the bookId from the body', async () => {
    await controller.add(req, { bookId: 'book-1' });
    expect(service.add).toHaveBeenCalledWith('user-from-token', 'book-1');
  });

  it('removes using the user id from the token', async () => {
    await controller.remove(req, 'book-1');
    expect(service.remove).toHaveBeenCalledWith('user-from-token', 'book-1');
  });
});

describe('AddToReadingListDto validation', () => {
  const errorsFor = async (body: object) => validate(plainToInstance(AddToReadingListDto, body) as object);

  it('accepts a valid UUID', async () => {
    expect(await errorsFor({ bookId: '3f2b8c1e-5d4a-4b6e-9a7c-1e2d3f4a5b6c' })).toHaveLength(0);
  });

  it('rejects a missing bookId', async () => {
    expect((await errorsFor({})).length).toBeGreaterThan(0);
  });

  it('rejects a non-UUID string', async () => {
    expect((await errorsFor({ bookId: 'banana' })).length).toBeGreaterThan(0);
  });

  it('rejects a number', async () => {
    expect((await errorsFor({ bookId: 123 })).length).toBeGreaterThan(0);
  });
});
