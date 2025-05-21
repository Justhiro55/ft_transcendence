import { FastifyInstance } from 'fastify';
import helmet from '@fastify/helmet';

export async function registerHelmetPlugin(app: FastifyInstance): Promise<void> {
  try {
    await app.register(helmet, {
      contentSecurityPolicy: {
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
      hsts: {
        maxAge: 15552000,
        includeSubDomains: true,
        preload: true
      },
      frameguard: {
        action: 'deny'
      }
    });

    app.log.info('Helmet security headers registered successfully');
  } catch (error) {
    app.log.error(`Failed to register Helmet plugin: ${error}`);
    throw error;
  }
}
