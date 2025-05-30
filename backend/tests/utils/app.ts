import fastify, { FastifyInstance } from 'fastify';
import configPlugins from '../../src/config/index.js';
import dbPlugin from '../../src/infrastructure/database/index.js';
import routes from '../../src/interface/routes/index.js';
import { addSchemas } from '../../src/interface/schemas/index.js';
import jwt, { FastifyJWTOptions } from '@fastify/jwt';
import { fileURLToPath } from 'url';
import path from 'path';

export async function buildTestApp(): Promise<FastifyInstance> {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_PATH = ':memory:';
  process.env.JWT_SECRET = 'test-secret';

  const app = fastify({
    logger: false,
    ajv: {
      customOptions: {
        removeAdditional: 'all',
        useDefaults: true,
        coerceTypes: true,
        allErrors: true
      }
    }
  });

  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);

  await app.register(configPlugins);

  await app.register(jwt, {
    secret: 'test-secret'
  } as FastifyJWTOptions);

  app.decorate("authenticate", async function(request: any, reply: any) {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  });

  app.addHook('onReady', async () => {
    if (app.db) {
      await app.db.exec('PRAGMA foreign_keys = ON;');
      console.log('Foreign key constraints enabled for tests');
    }
  });

  await app.register(dbPlugin);

  addSchemas(app);

  await app.register(routes, { prefix: '/api' });

  await app.ready();

  return app;
}

export async function buildTestAppWithMock(mocks: Record<string, any> = {}): Promise<FastifyInstance> {
  const app = await buildTestApp();

  Object.entries(mocks).forEach(([key, value]) => {
    if (app.hasDecorator(key)) {
      app.decorate(key, value);
    } else {
      app[key] = value;
    }
  });

  return app;
}
