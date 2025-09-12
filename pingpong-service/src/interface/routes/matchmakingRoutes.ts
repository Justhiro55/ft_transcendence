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

  fastify.post('/queue/join', {
    onRequest: [fastify.authenticate],
    schema: joinQueueSchema
  }, matchmakingController.joinQueue.bind(matchmakingController));

  fastify.post('/queue/leave', {
    onRequest: [fastify.authenticate],
    schema: leaveQueueSchema
  }, matchmakingController.leaveQueue.bind(matchmakingController));

  fastify.get('/queue/:queueType/players', {
    onRequest: [fastify.authenticate],
    schema: getPlayersInQueueSchema
  }, matchmakingController.getPlayersInQueue.bind(matchmakingController));

  fastify.get('/matches/recent', {
    onRequest: [fastify.authenticate],
    schema: getRecentMatchesSchema
  }, matchmakingController.getRecentMatches.bind(matchmakingController));

  fastify.get('/players/:playerId/history', {
    onRequest: [fastify.authenticate],
    schema: getMatchHistorySchema
  }, matchmakingController.getMatchHistory.bind(matchmakingController));

  fastify.get('/players/:playerId/stats', {
    onRequest: [fastify.authenticate],
    schema: getPlayerStatsSchema
  }, matchmakingController.getPlayerStats.bind(matchmakingController));

  fastify.get('/leaderboard', {
    onRequest: [fastify.authenticate],
    schema: getLeaderboardSchema
  }, matchmakingController.getLeaderboard.bind(matchmakingController));

  fastify.put('/players/:playerId/skill', {
    onRequest: [fastify.authenticate],
    schema: updatePlayerSkillSchema
  }, matchmakingController.updatePlayerSkill.bind(matchmakingController));

  fastify.log.info('Matchmaking routes registered successfully!');
}
