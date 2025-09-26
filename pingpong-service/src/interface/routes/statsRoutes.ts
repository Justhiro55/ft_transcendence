import { FastifyInstance } from 'fastify';

export default async function statsRoutes(fastify: FastifyInstance, options: any) {
  const statsController = fastify.diContainer.resolve('statsController');

  fastify.log.info('Registering stats routes...');

  // ユーザー統計取得
  fastify.get('/users/:userId/stats', {
    schema: {
      params: {
        type: 'object',
        properties: {
          userId: { type: 'string' }
        },
        required: ['userId']
      }
    }
  }, statsController.getUserStats.bind(statsController));

  // マッチ履歴取得
  fastify.get('/users/:userId/match-history', {
    schema: {
      params: {
        type: 'object',
        properties: {
          userId: { type: 'string' }
        },
        required: ['userId']
      }
    }
  }, statsController.getMatchHistory.bind(statsController));

  // 全ユーザーの統計一覧（ランキング用）
  fastify.get('/leaderboard', statsController.getLeaderboard.bind(statsController));

  fastify.log.info('Stats routes registered successfully!');
}