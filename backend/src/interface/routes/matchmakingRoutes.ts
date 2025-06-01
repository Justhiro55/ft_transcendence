import { FastifyInstance } from 'fastify';
import { MatchmakingController } from '../controllers/MatchmakingController.js';
import {
  joinQueueSchema,
  leaveQueueSchema,
  getPlayersInQueueSchema,
  getRecentMatchesSchema,
  getMatchHistorySchema,
  getPlayerStatsSchema,
  getLeaderboardSchema,
  updatePlayerSkillSchema
} from '../schemas/matchmakingSchemas.js';

export const autoPrefix = '/matchmaking';

export default async function matchmakingRoutes(fastify: FastifyInstance): Promise<void> {
  const matchmakingController = fastify.diContainer.resolve('matchmakingController');

  fastify.log.info('Registering matchmaking routes...');

  fastify.post('/queue/join', { schema: joinQueueSchema }, matchmakingController.joinQueue.bind(matchmakingController));

  fastify.post('/queue/leave', { schema: leaveQueueSchema }, matchmakingController.leaveQueue.bind(matchmakingController));

  fastify.get('/queue/:queueType/players', { schema: getPlayersInQueueSchema }, matchmakingController.getPlayersInQueue.bind(matchmakingController));

  fastify.get('/matches/recent', { schema: getRecentMatchesSchema }, matchmakingController.getRecentMatches.bind(matchmakingController));

  fastify.get('/players/:playerId/history', { schema: getMatchHistorySchema }, matchmakingController.getMatchHistory.bind(matchmakingController));

  fastify.get('/players/:playerId/stats', { schema: getPlayerStatsSchema }, matchmakingController.getPlayerStats.bind(matchmakingController));

  fastify.get('/leaderboard', { schema: getLeaderboardSchema }, matchmakingController.getLeaderboard.bind(matchmakingController));

  fastify.put('/players/:playerId/skill', { schema: updatePlayerSkillSchema }, matchmakingController.updatePlayerSkill.bind(matchmakingController));

  fastify.log.info('Matchmaking routes registered successfully!');
}
