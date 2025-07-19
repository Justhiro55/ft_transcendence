import fp from 'fastify-plugin';
import { FastifyInstance } from 'fastify';
import { MatchmakingService } from '../application/services/MatchmakingService.js';
import { MatchmakingController } from '../interface/controllers/MatchmakingController.js';
import { UserController } from '../interface/controllers/UserController.js';
import { PlayerController } from '../interface/controllers/PlayerController.js';
import { GameController } from '../interface/controllers/GameController.js';
import { UserService } from '../application/services/UserService.js';
import { PlayerService } from '../application/services/PlayerService.js';
import { AuthService } from '../application/services/AuthService.js';
import { FastifyJwtService } from '../infrastructure/services/FastifyJwtService.js';
import { PrismaMatchmakingRepository } from '../infrastructure/repositories/PrismaMatchmakingRepository.js';
import { GameService } from '../application/services/GameService.js';
import { HealthService } from '../application/services/HealthService.js';
import { createContainer, asClass, asFunction, asValue, Lifetime, AwilixContainer } from 'awilix';
import { PrismaGameRepository } from '../infrastructure/repositories/PrismaGameRepository.js';
import { PrismaPlayerRepository } from '../infrastructure/repositories/PrismaPlayerRepository.js';
import { PrismaUserRepository } from '../infrastructure/repositories/PrismaUserRepository.js';
import { PrismaTournamentRepository } from '../infrastructure/repositories/PrismaTournamentRepository.js';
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
    matchmakingRepository: asFunction(({ prisma }) => {
      return new PrismaMatchmakingRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    gameRepository: asFunction(({ prisma }) => {
      return new PrismaGameRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    playerRepository: asFunction(({ prisma }) => {
      return new PrismaPlayerRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    userRepository: asFunction(({ prisma }) => {
      return new PrismaUserRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    tournamentRepository: asFunction(({ prisma }) => {
      return new PrismaTournamentRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    })
  });

  container.register({
    gameService: asClass(GameService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    matchmakingService: asClass(MatchmakingService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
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
    playerService: asClass(PlayerService, {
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
    matchmakingController: asClass(MatchmakingController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    gameController: asClass(GameController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    userController: asClass(UserController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    playerController: asClass(PlayerController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    })
  });

  fastify.decorate('diContainer', container);

  fastify.log.info('Dependency injection container configured');
}, {
  name: 'diPlugin'
});
