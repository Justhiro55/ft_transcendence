import { PrismaClient } from '../../generated/prisma/index.js';

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  services: {
    database: 'connected' | 'disconnected';
    memory: string;
  };
}

export class HealthService {
  constructor(private prisma: PrismaClient) {}

  async checkHealth(): Promise<HealthCheckResult> {
    const timestamp = new Date().toISOString();
    let databaseStatus: 'connected' | 'disconnected' = 'disconnected';

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      databaseStatus = 'connected';
    } catch (error) {
      console.error('Database health check failed:', error);
    }

    const memoryUsage = process.memoryUsage();
    const memoryInfo = `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`;

    return {
      status: databaseStatus === 'connected' ? 'healthy' : 'unhealthy',
      timestamp,
      services: {
        database: databaseStatus,
        memory: memoryInfo
      }
    };
  }
}
