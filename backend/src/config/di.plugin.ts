import fp from 'fastify-plugin';
import { FastifyInstance } from 'fastify';
import { MatchmakingService } from '../application/services/MatchmakingService.js';
import { MatchmakingController } from '../interface/controllers/MatchmakingController.js';
import { PlayerController } from '../interface/controllers/PlayerController.js';
import { MatchmakingRepositoryImpl } from '../infrastructure/repositories/MatchmakingRepository.js';
import { GameService } from '../application/services/GameService.js';
import { createContainer, asClass, asFunction, asValue, Lifetime, AwilixContainer } from 'awilix';
import { PrismaGameRepository } from '../infrastructure/repositories/PrismaGameRepository.js';
import { PrismaPlayerRepository } from '../infrastructure/repositories/PrismaPlayerRepository.js';
import { PrismaTournamentRepository } from '../infrastructure/repositories/PrismaTournamentRepository.js';
import { prisma } from '../infrastructure/database/prisma/index.js';

declare module 'fastify' {
  interface FastifyInstance {
    diContainer: AwilixContainer;
  }
}

export default fp(async (fastify: FastifyInstance) => {
  const container = createContainer();

  // Register Prisma client as a singleton
  container.register({
    prisma: asValue(prisma)
  });

  container.register({
    matchmakingRepository: asClass(MatchmakingRepositoryImpl, {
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
    })
  });

  container.register({
    matchmakingController: asClass(MatchmakingController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    playerController: asFunction(({ playerRepository }) => {
      return new PlayerController({ playerRepository }, fastify);
    }, {
      lifetime: Lifetime.SINGLETON
    })
  });

  fastify.decorate('diContainer', container);

  fastify.log.info('Dependency injection container configured');
}, {
  name: 'diPlugin'
});
