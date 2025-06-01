import { FastifyInstance } from 'fastify';
import { GameController } from '../controllers/GameController.js';
import { GameService } from '../../application/services/GameService.js';
import { SqliteGameRepository } from '../../infrastructure/repositories/SqliteGameRepository.js';
import {
  createGameSchema,
  updateScoreSchema,
  endGameSchema,
  finishGameSchema,
  gameIdParamSchema,
  getAllGamesSchema,
  getGamesByPlayerSchema,
  updateGameStateSchema,
  deleteGameSchema,
  getActiveGameByPlayerSchema,
  startGameSchema
} from '../schemas/gameSchemas.js';

const gameRepository = new SqliteGameRepository();
const gameService = new GameService(gameRepository);
const gameController = new GameController(gameService);

export default async function gameRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.post('/', { schema: createGameSchema }, gameController.createGame.bind(gameController));

  fastify.get('/', { schema: getAllGamesSchema }, gameController.getAllGames.bind(gameController));

  fastify.get('/:id', { schema: gameIdParamSchema }, gameController.getGame.bind(gameController));

  fastify.get('/players/:playerId', { schema: getGamesByPlayerSchema }, gameController.getGamesByPlayerId.bind(gameController));

  fastify.get('/players/:playerId/active', { schema: getActiveGameByPlayerSchema }, gameController.getActiveGamesByPlayerId.bind(gameController));

  fastify.put('/:id/state', { schema: updateGameStateSchema }, gameController.updateGameState.bind(gameController));

  fastify.put('/:id/score', { schema: updateScoreSchema }, gameController.updateScore.bind(gameController));

  fastify.put('/:id/end', { schema: endGameSchema }, gameController.endGame.bind(gameController));

  fastify.post('/:id/finish', { schema: finishGameSchema }, gameController.endGame.bind(gameController));

  fastify.delete('/:id', { schema: deleteGameSchema }, gameController.deleteGame.bind(gameController));

  fastify.post('/:id/start', { schema: startGameSchema }, gameController.startGame.bind(gameController));
}
