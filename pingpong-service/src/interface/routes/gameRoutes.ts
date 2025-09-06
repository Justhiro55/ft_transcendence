import { FastifyInstance } from "fastify";
import { GameController } from "../controllers/GameController.js";
import {
  createGameSchema,
  endGameSchema,
  finishGameSchema,
  gameIdParamSchema,
  getAllGamesSchema,
  getGamesByPlayerSchema,
  updateGameStateSchema,
  deleteGameSchema,
  getActiveGameByPlayerSchema,
  startGameSchema,
} from "../schemas/gameSchemas.js";

export default async function gameRoutes(
  fastify: FastifyInstance
): Promise<void> {
  const gameController =
    fastify.diContainer.resolve<GameController>("gameController");

  fastify.post(
    "/",
    {
      onRequest: [fastify.authenticate],
      schema: createGameSchema
    },
    gameController.createGame.bind(gameController)
  );

  fastify.get(
    "/",
    {
      onRequest: [fastify.authenticate],
      schema: getAllGamesSchema
    },
    gameController.getAllGames.bind(gameController)
  );

  fastify.get(
    "/:id",
    {
      onRequest: [fastify.authenticate],
      schema: gameIdParamSchema
    },
    gameController.getGame.bind(gameController)
  );

  fastify.get(
    "/players/:playerId",
    {
      onRequest: [fastify.authenticate],
      schema: getGamesByPlayerSchema
    },
    gameController.getGamesByPlayerId.bind(gameController)
  );

  fastify.get(
    "/players/:playerId/active",
    {
      onRequest: [fastify.authenticate],
      schema: getActiveGameByPlayerSchema
    },
    gameController.getActiveGamesByPlayerId.bind(gameController)
  );

  fastify.put(
    "/:id/state",
    {
      onRequest: [fastify.authenticate],
      schema: updateGameStateSchema
    },
    gameController.updateGameState.bind(gameController)
  );

  fastify.put(
    "/:id/end",
    {
      onRequest: [fastify.authenticate],
      schema: endGameSchema
    },
    gameController.endGame.bind(gameController)
  );

  fastify.post(
    "/:id/finish",
    {
      onRequest: [fastify.authenticate],
      schema: finishGameSchema
    },
    gameController.endGame.bind(gameController)
  );

<<<<<<< HEAD
  fastify.delete(
    "/:id",
    {
      onRequest: [fastify.authenticate],
      schema: deleteGameSchema
    },
    gameController.deleteGame.bind(gameController)
  );

  fastify.post(
    "/:id/start",
    {
      onRequest: [fastify.authenticate],
      schema: startGameSchema
    },
    gameController.startGame.bind(gameController)
  );
=======
  fastify.put('/:id/end', {
    onRequest: [fastify.authenticate],
    schema: endGameSchema
  }, gameController.endGame.bind(gameController));

  fastify.post('/:id/finish', {
    onRequest: [fastify.authenticate],
    schema: finishGameSchema
  }, gameController.endGame.bind(gameController));

  fastify.delete('/:id', {
    onRequest: [fastify.authenticate],
    schema: deleteGameSchema
  }, gameController.deleteGame.bind(gameController));

  fastify.post('/:id/start', {
    onRequest: [fastify.authenticate],
    schema: startGameSchema
  }, gameController.startGame.bind(gameController));
>>>>>>> 1bfc513 (feat: pingpong-service required to JWT Auth)
}
