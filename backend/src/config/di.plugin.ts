import fp from 'fastify-plugin';
import { FastifyInstance } from 'fastify';
import { MatchmakingService } from '../application/services/MatchmakingService.js';
import { MatchmakingController } from '../interface/controllers/MatchmakingController.js';
import { MatchmakingRepositoryImpl } from '../infrastructure/repositories/MatchmakingRepository.js';
import { GameService } from '../application/services/GameService.js';
import { createContainer, asClass, asFunction, Lifetime, AwilixContainer } from 'awilix';
import { SqliteGameRepository } from '../infrastructure/repositories/SqliteGameRepository.js';
import { SqlitePlayerRepository } from '../infrastructure/repositories/SqlitePlayerRepository.js';

declare module 'fastify' {
  interface FastifyInstance {
    diContainer: AwilixContainer;
  }
}

export default fp(async (fastify: FastifyInstance) => {
  const container = createContainer();

  // 저장소
  container.register({
    matchmakingRepository: asClass(MatchmakingRepositoryImpl, {
      lifetime: Lifetime.SINGLETON
    }),
    gameRepository: asClass(SqliteGameRepository, {
      lifetime: Lifetime.SINGLETON
    }),
    playerRepository: asClass(SqlitePlayerRepository, {
      lifetime: Lifetime.SINGLETON
    })
  });

  // 서비스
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

  // 컨트롤러
  container.register({
    matchmakingController: asClass(MatchmakingController, {
      lifetime: Lifetime.SINGLETON,
      injectionMode: 'CLASSIC'
    })
  });

  fastify.decorate('diContainer', container);

  fastify.log.info('Dependency injection container configured');
}, {
  name: 'diPlugin'
});
