import { jest } from '@jest/globals';
import 'reflect-metadata';
import { ExecutionContext } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ROLES_KEY } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { GenresController } from './genres.controller';

const proto = GenresController.prototype as any;
const guardsOf = (name: string) => Reflect.getMetadata(GUARDS_METADATA, proto[name]) as unknown[] | undefined;
const rolesOf = (name: string) => Reflect.getMetadata(ROLES_KEY, proto[name]) as Role[] | undefined;

function contextFor(handlerName: string, user: unknown): ExecutionContext {
  return {
    getHandler: () => proto[handlerName],
    getClass: () => GenresController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('GenresController access rules', () => {
  it.each(['findAll', 'findOne'])('%s stays public', (name) => {
    expect(guardsOf(name)).toBeUndefined();
    expect(rolesOf(name)).toBeUndefined();
  });

  it.each(['create', 'update', 'remove'])('%s requires login and the LIBRARIAN role', (name) => {
    expect(guardsOf(name)).toEqual([JwtAuthGuard, RolesGuard]);
    expect(rolesOf(name)).toEqual([Role.LIBRARIAN]);
  });

  describe('RolesGuard on the write routes', () => {
    const guard = new RolesGuard(new Reflector());

    it.each(['create', 'update', 'remove'])('rejects a PATRON on %s', (name) => {
      expect(guard.canActivate(contextFor(name, { id: 'p1', role: Role.PATRON }))).toBe(false);
    });

    it.each(['create', 'update', 'remove'])('rejects a request with no user on %s', (name) => {
      expect(guard.canActivate(contextFor(name, undefined))).toBe(false);
    });

    it.each(['create', 'update', 'remove'])('allows a LIBRARIAN on %s', (name) => {
      expect(guard.canActivate(contextFor(name, { id: 'l1', role: Role.LIBRARIAN }))).toBe(true);
    });
  });
});

describe('GenresController delegation', () => {
  it('still passes the body to the service on create', async () => {
    const service = { create: jest.fn<any>() };
    const controller = new GenresController(service as any);
    await controller.create({ name: 'Poetry' } as any);
    expect(service.create).toHaveBeenCalledWith({ name: 'Poetry' });
  });
});
