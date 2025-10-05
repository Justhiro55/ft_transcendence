import fp from 'fastify-plugin';
import { FastifyInstance } from 'fastify';
import { MatchmakingService } from '../application/services/MatchmakingService.js';
import { MatchmakingController } from '../interface/controllers/MatchmakingController.js';
import { PlayerController } from '../interface/controllers/PlayerController.js';
import { GameController } from '../interface/controllers/GameController.js';
import { StatsController } from '../interface/controllers/StatsController.js';
import { PlayerService } from '../application/services/PlayerService.js';
import { StatsService } from '../application/services/StatsService.js';
import { FastifyJwtService } from '../infrastructure/services/FastifyJwtService.js';
import { PrismaMatchmakingRepository } from '../infrastructure/repositories/PrismaMatchmakingRepository.js';
import { GameService } from '../application/services/GameService.js';
import { GameEngineService } from '../application/services/GameEngineService.js';
import { HealthService } from '../application/services/HealthService.js';
import { createContainer, asClass, asFunction, asValue, Lifetime, AwilixContainer } from 'awilix';
import { PrismaGameRepository } from '../infrastructure/repositories/PrismaGameRepository.js';
import { PrismaPlayerRepository } from '../infrastructure/repositories/PrismaPlayerRepository.js';
import { PrismaTournamentRepository } from '../infrastructure/repositories/PrismaTournamentRepository.js';
import { prisma } from '../infrastructure/database/prisma/index.js';
import { WebsockeBroadCaster } from '../infrastructure/services/websocketBroadCaster.js';
import { TournamentService } from '../application/services/TournamentService.js';
import { HttpMessageRepository } from '../infrastructure/repositories/HttpMessageRepository.js';

declare module 'fastify' {
  interface FastifyInstance {
    diContainer: AwilixContainer;
  }
}

export default fp(async (fastify: FastifyInstance) => {
  const container = createContainer();

  container.register({
    prisma: asValue(prisma),
    fastify: asValue(fastify)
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
    tournamentRepository: asFunction(({ prisma }) => {
      return new PrismaTournamentRepository(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    messageRepository: asFunction(() => {
      return new HttpMessageRepository();
    }, {
      lifetime: Lifetime.SINGLETON
    })
  });

  container.register({
    tournamentService: asFunction(({ tournamentRepository, gameService, playerService, messageRepository, fastify }) => {
      return new TournamentService(tournamentRepository, gameService, playerService, messageRepository, fastify);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    gameService: asClass(GameService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    gameEngineService: asClass(GameEngineService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    matchmakingService: asClass(MatchmakingService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    jwtService: asFunction(() => {
      return new FastifyJwtService(fastify);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    playerService: asClass(PlayerService, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    healthService: asFunction(({ prisma }) => {
      return new HealthService(prisma);
    }, {
      lifetime: Lifetime.SINGLETON
    }),
    statsService: asFunction(({ prisma }) => {
      return new StatsService(prisma);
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
    playerController: asClass(PlayerController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    statsController: asClass(StatsController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    }),
    websocketBroadCaster: asClass(WebsockeBroadCaster, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    })
  });

  fastify.decorate('diContainer', container);

  fastify.log.info('Dependency injection container configured');
}, {
  name: 'diPlugin'
});
