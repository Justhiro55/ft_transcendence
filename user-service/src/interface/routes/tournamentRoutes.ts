import { FastifyInstance } from 'fastify';
import { TournamentController } from '../controllers/TournamentController.js';
import { TournamentService } from '../../application/services/TournamentService.js';
import { PrismaTournamentRepository } from '../../infrastructure/repositories/PrismaTournamentRepository.js';
import { PrismaPlayerRepository } from '../../infrastructure/repositories/PrismaPlayerRepository.js';
import { PlayerService } from '../../application/services/PlayerService.js';
import { GameService } from '../../application/services/GameService.js';
import { PrismaGameRepository } from '../../infrastructure/repositories/PrismaGameRepository.js';
import { prisma } from '../../infrastructure/database/prisma/index.js';
import {
  createTournamentSchema,
  tournamentIdParamSchema,
  tournamentPlayerIdParamSchema,
  tournamentStatusParamSchema,
  tournamentPlayerSchema,
  tournamentMatchIdParamSchema,
  tournamentWinnerSchema,
  getAllTournamentsSchema,
  deleteTournamentSchema,
  addPlayerToTournamentSchema,
  removePlayerFromTournamentSchema,
  startTournamentSchema,
  getCurrentRoundMatchesSchema,
  announceTournamentMatchesSchema,
  createGameForMatchSchema,
  setMatchResultSchema,
  registerPlayerForTournamentSchema,
  getTournamentPlayersSchema
} from '../schemas/tournamentSchemas.js';

const tournamentRepository = new PrismaTournamentRepository(prisma);
const playerRepository = new PrismaPlayerRepository(prisma);
const gameRepository = new PrismaGameRepository(prisma);
const playerService = new PlayerService(playerRepository);
const gameService = new GameService(gameRepository);
const tournamentService = new TournamentService(tournamentRepository, gameService, playerService);
const tournamentController = new TournamentController(tournamentService);

export default async function tournamentRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.post('/', { schema: createTournamentSchema }, tournamentController.createTournament.bind(tournamentController));

  fastify.get('/', { schema: getAllTournamentsSchema }, tournamentController.getAllTournaments.bind(tournamentController));

  fastify.get('/:id', { schema: tournamentIdParamSchema }, tournamentController.getTournament.bind(tournamentController));

  fastify.get('/players/:playerId', { schema: tournamentPlayerIdParamSchema }, tournamentController.getTournamentsByPlayerId.bind(tournamentController));

  fastify.get('/status/:status', { schema: tournamentStatusParamSchema }, tournamentController.getTournamentsByStatus.bind(tournamentController));

  fastify.post('/:id/players/register', { schema: registerPlayerForTournamentSchema }, tournamentController.registerPlayerForTournament.bind(tournamentController));
  fastify.get('/:id/players', { schema: getTournamentPlayersSchema }, tournamentController.getTournamentPlayers.bind(tournamentController));

  fastify.delete('/:id/players/:playerId', { schema: removePlayerFromTournamentSchema }, tournamentController.removePlayerFromTournament.bind(tournamentController));

  fastify.post('/:id/start', { schema: startTournamentSchema }, tournamentController.startTournament.bind(tournamentController));



  fastify.get('/:id/current-round', { schema: getCurrentRoundMatchesSchema }, tournamentController.getCurrentRoundMatches.bind(tournamentController));

  fastify.post('/:id/matches/:matchId/game', { schema: createGameForMatchSchema }, tournamentController.createGameForMatch.bind(tournamentController));

  fastify.post('/:id/matches/:matchId/result', { schema: setMatchResultSchema }, tournamentController.setMatchResult.bind(tournamentController));

  fastify.get('/:id/announce', { schema: announceTournamentMatchesSchema }, tournamentController.announceTournamentMatches.bind(tournamentController));

  fastify.delete('/:id', { schema: deleteTournamentSchema }, tournamentController.deleteTournament.bind(tournamentController));
}
