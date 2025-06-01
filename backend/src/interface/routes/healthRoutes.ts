import { FastifyInstance } from 'fastify';
import { HealthService } from '../../application/services/HealthService.js';
import { healthCheckSchema, livenessSchema, readinessSchema } from '../schemas/healthSchemas.js';

export const autoPrefix = '/health';

export default async function (fastify: FastifyInstance, options: any) {
  fastify.log.info('Registering health check routes...');

  const healthService = new HealthService(fastify.log);

  fastify.get('/', { schema: healthCheckSchema }, async (request, reply) => {
    const services = {
      database: 'unknown',
      vault: 'unknown'
    };

    try {
      const dbStatus = await healthService.checkDatabaseHealth();
      services.database = dbStatus ? 'up' : 'down';
    } catch (error) {
      fastify.log.error(`Database health check error: ${error}`);
      services.database = 'down';
    }

    if (fastify.vault) {
      try {
        const isVaultInitialized = await fastify.vault.isInitialized();
        services.vault = isVaultInitialized ? 'up' : 'down';
      } catch (error) {
        fastify.log.error(`Vault health check error: ${error}`);
        services.vault = 'down';
      }
    }

    const status = services.database === 'up' ? 'up' : 'down';

    return {
      status,
      timestamp: new Date().toISOString(),
      services
    };
  });

  fastify.get('/liveness', { schema: livenessSchema }, async () => {
    return { status: 'ok' };
  });

  fastify.get('/readiness', { schema: readinessSchema }, async (request, reply) => {
    try {
      const dbReady = await healthService.checkDatabaseReadiness();
      if (dbReady) {
        return { status: 'ok' };
      } else {
        reply.code(503);
        return { status: 'not ready' };
      }
    } catch (error) {
      fastify.log.error(`Database readiness check error: ${error}`);
      reply.code(503);
      return { status: 'not ready' };
    }
  });

  fastify.log.info('Health check routes registered successfully!');
}
