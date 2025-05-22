import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import helmet from '@fastify/helmet';

const helmetPlugin: FastifyPluginAsync<{ contentSecurityPolicy?: boolean }> = async (
  fastify: FastifyInstance,
  opts,
): Promise<void> => {
  try {
    const isDev = fastify.config?.NODE_ENV === 'development';

    await fastify.register(helmet, {
      contentSecurityPolicy: opts.contentSecurityPolicy === false ? false : {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'", "wss:"],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: []
        }
      },
      crossOriginEmbedderPolicy: false,
      hsts: isDev
        ? false
        : {
            maxAge: 15552000,
            includeSubDomains: true,
            preload: true
          },
      frameguard: {
        action: 'deny'
      }
    });

    fastify.log.info('Helmet security headers registered successfully');
  } catch (error: any) {
    fastify.log.error(`Helmet plugin failed: ${error.message || error}`);
    throw error;
  }
};

export default fp(helmetPlugin, {
  name: 'helmet-plugin'
});
