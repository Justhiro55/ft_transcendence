import { FastifyRequest, FastifyReply } from 'fastify';
import { StatsService } from '../../application/services/StatsService.js';

interface StatsParams {
  userId: string;
}

export class StatsController {
  constructor(private statsService: StatsService) {}

  async getUserStats(request: FastifyRequest<{ Params: StatsParams }>, reply: FastifyReply) {
    try {
      const userId = parseInt(request.params.userId);
      
      if (isNaN(userId)) {
        return reply.status(400).send({
          error: 'Invalid user ID',
          message: 'User ID must be a number'
        });
      }

      const stats = await this.statsService.getUserStats(userId);
      
      return reply.send({
        success: true,
        data: stats
      });
    } catch (error) {
      request.log.error(error, 'Error getting user stats');
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to retrieve user statistics'
      });
    }
  }

  async getMatchHistory(request: FastifyRequest<{ Params: StatsParams }>, reply: FastifyReply) {
    try {
      const userId = parseInt(request.params.userId);
      
      if (isNaN(userId)) {
        return reply.status(400).send({
          error: 'Invalid user ID',
          message: 'User ID must be a number'
        });
      }

      const matchHistory = await this.statsService.getMatchHistory(userId);
      
      return reply.send({
        success: true,
        data: matchHistory
      });
    } catch (error) {
      request.log.error(error, 'Error getting match history');
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to retrieve match history'
      });
    }
  }

  async getLeaderboard(request: FastifyRequest, reply: FastifyReply) {
    try {
      const leaderboard = await this.statsService.getLeaderboard();
      
      return reply.send({
        success: true,
        data: leaderboard
      });
    } catch (error) {
      request.log.error(error, 'Error getting leaderboard');
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to retrieve leaderboard'
      });
    }
  }
}