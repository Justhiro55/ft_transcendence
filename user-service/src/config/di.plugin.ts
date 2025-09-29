import fp from 'fastify-plugin';
import { FastifyInstance } from 'fastify';
import { UserController } from '../interface/controllers/UserController.js';
import { BlockController } from '../interface/controllers/BlockController.js';
import { FriendController } from '../interface/controllers/FriendController.js';
import { UserService } from '../application/services/UserService.js';
import { TOTPService } from '../application/services/TOTPService.js';
import { AuthService } from '../application/services/AuthService.js';
import { BlockService } from '../application/services/BlockService.js';
import { FriendService } from '../application/services/FriendService.js';
import { FastifyJwtService } from '../infrastructure/services/FastifyJwtService.js';
import { PrismaUserRepository } from '../infrastructure/repositories/PrismaUserRepository.js';
import { PrismaBlockRepository } from '../infrastructure/repositories/PrismaBlockRepository.js';
import { PrismaFriendshipRepository } from '../infrastructure/repositories/PrismaFriendshipRepository.js';
import { HealthService } from '../application/services/HealthService.js';
import { createContainer, asClass, asFunction, asValue, Lifetime, AwilixContainer } from 'awilix';
import { prisma } from '../infrastructure/database/prisma/index.js';

declare module 'fastify' {
  interface FastifyInstance {
    diContainer: AwilixContainer;
  }
}

export let container: AwilixContainer;

export default fp(async (fastify: FastifyInstance) => {
  container = createContainer();

  container.register({
    prisma: asValue(prisma)
  });

  container.register({
    userRepository: asFunction(({ prisma }) => {
      return new PrismaUserRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    blockRepository: asFunction(({ prisma }) => {
      return new PrismaBlockRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    friendshipRepository: asFunction(({ prisma }) => {
      return new PrismaFriendshipRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    })
  });

  container.register({
    userService: asClass(UserService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    totpService: asClass(TOTPService, {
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
    }),
   blockService: asClass(BlockService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    friendService: asClass(FriendService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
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
    totpService: asClass(TOTPService, {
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
    blockController: asClass(BlockController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    friendController: asFunction(({ friendService }) => {
      return new FriendController(friendService, fastify);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
  });

  // fastify.decorate('diContainer', container); // Removed duplicate decoration

  fastify.log.info('Dependency injection container configured');
}, {
  name: 'diPlugin'
});
