import { FastifyInstance } from 'fastify';
import { HealthService } from '../../application/services/HealthService.js';
import { healthCheckSchema, livenessSchema, readinessSchema } from '../schemas/healthSchemas.js';

export const autoPrefix = '/health';

export default async function (fastify: FastifyInstance, options: any) {
  fastify.log.info('Registering health check routes...');

  fastify.get('/', { schema: healthCheckSchema }, async (request, reply) => {
    try {
      const healthService = fastify.diContainer.resolve<HealthService>('healthService');
      const healthResult = await healthService.checkHealth();

      if (healthResult.status === 'healthy') {
        return reply.status(200).send(healthResult);
      } else {
        return reply.status(503 as any).send(healthResult);
      }
    } catch (error) {
<<<<<<< HEAD
      fastify.log.error(`Health check error: ${error}`);
      return reply.status(503 as any).send({
=======
      fastify.log.error(`Health check error:`);
      return reply.status(503).send({
>>>>>>> develop
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        services: {
          database: 'disconnected',
          memory: 'unknown'
        }
      });
    }
  });

  fastify.get('/liveness', { schema: livenessSchema }, async () => {
    return { status: 'ok' };
  });

  fastify.get('/readiness', { schema: readinessSchema }, async (request, reply) => {
    try {
      const healthService = fastify.diContainer.resolve<HealthService>('healthService');
      const healthResult = await healthService.checkHealth();

      if (healthResult.status === 'healthy') {
        return reply.status(200).send({
          status: 'ready',
          timestamp: healthResult.timestamp
        });
      } else {
        return reply.status(503 as any).send({
          status: 'not_ready',
          timestamp: healthResult.timestamp
        });
      }
    } catch (error) {
      fastify.log.error(`Readiness check error:`);
      return reply.status(503).send({
        status: 'not_ready',
        timestamp: new Date().toISOString()
      });
    }
  });

  fastify.log.info('Health check routes registered successfully!');
}
