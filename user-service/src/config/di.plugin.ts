import fp from 'fastify-plugin';
import { FastifyInstance } from 'fastify';
import { UserController } from '../interface/controllers/UserController.js';
import { UserService } from '../application/services/UserService.js';
import { AuthService } from '../application/services/AuthService.js';
import { FastifyJwtService } from '../infrastructure/services/FastifyJwtService.js';
import { PrismaUserRepository } from '../infrastructure/repositories/PrismaUserRepository.js';
import { HealthService } from '../application/services/HealthService.js';
import { createContainer, asClass, asFunction, asValue, Lifetime, AwilixContainer } from 'awilix';
import { prisma } from '../infrastructure/database/prisma/index.js';

declare module 'fastify' {
  interface FastifyInstance {
    diContainer: AwilixContainer;
  }
}

export default fp(async (fastify: FastifyInstance) => {
  const container = createContainer();

  container.register({
    prisma: asValue(prisma)
  });

  container.register({
    userRepository: asFunction(({ prisma }) => {
      return new PrismaUserRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
  });

  container.register({
    userService: asClass(UserService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    authService: asClass(AuthService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    jwtService: asFunction(() => {
      return new FastifyJwtService(fastify);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    healthService: asFunction(({ prisma }) => {
      return new HealthService(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    })
  });

  container.register({
    userController: asClass(UserController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    })
  });

  fastify.decorate('diContainer', container);

  container.register({
    hashingService: asClass(AuthService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    jwtService: asFunction(() => {
      return new FastifyJwtService(fastify);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    userService: asClass(UserService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    healthService: asFunction(({ prisma }) => {
      return new HealthService(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    })
  });

  container.register({
    userController: asClass(UserController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
  });

  // fastify.decorate('diContainer', container); // Removed duplicate decoration

  fastify.log.info('Dependency injection container configured');
}, {
  name: 'diPlugin'
});
