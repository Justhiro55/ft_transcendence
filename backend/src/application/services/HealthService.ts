import { FastifyLoggerInstance } from 'fastify';
import { DatabaseConnection } from '../../infrastructure/database/connection.js';

export class HealthService {
  private logger: FastifyLoggerInstance;

  constructor(logger: FastifyLoggerInstance) {
    this.logger = logger;
  }

  async checkDatabaseHealth(): Promise<boolean> {
    try {
      await DatabaseConnection.getInstance();
      return true;
    } catch (error) {
      this.logger.error(`Database health check failed: ${error}`);
      return false;
    }
  }

  async checkDatabaseReadiness(): Promise<boolean> {
    try {
      const db = await DatabaseConnection.getInstance();
      if (db) {
        return true;
      }
      return false;
    } catch (error) {
      this.logger.error(`Database readiness check failed: ${error}`);
      return false;
    }
  }
}
