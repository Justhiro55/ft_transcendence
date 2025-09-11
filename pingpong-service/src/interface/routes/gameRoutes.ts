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
    { schema: createGameSchema },
    gameController.createGame.bind(gameController)
  );

  fastify.get(
    "/",
    { schema: getAllGamesSchema },
    gameController.getAllGames.bind(gameController)
  );

  fastify.get(
    "/:id",
    { schema: gameIdParamSchema },
    gameController.getGame.bind(gameController)
  );

  fastify.get(
    "/players/:playerId",
    { schema: getGamesByPlayerSchema },
    gameController.getGamesByPlayerId.bind(gameController)
  );

  fastify.get(
    "/players/:playerId/active",
    { schema: getActiveGameByPlayerSchema },
    gameController.getActiveGamesByPlayerId.bind(gameController)
  );

  fastify.put(
    "/:id/state",
    { schema: updateGameStateSchema },
    gameController.updateGameState.bind(gameController)
  );

  fastify.put(
    "/:id/end",
    { schema: endGameSchema },
    gameController.endGame.bind(gameController)
  );

  fastify.post(
    "/:id/finish",
    { schema: finishGameSchema },
    gameController.endGame.bind(gameController)
  );

  fastify.delete(
    "/:id",
    { schema: deleteGameSchema },
    gameController.deleteGame.bind(gameController)
  );

  fastify.post(
    "/:id/start",
    { schema: startGameSchema },
    gameController.startGame.bind(gameController)
  );
}
