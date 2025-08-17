import fastify, { FastifyInstance } from 'fastify';
import configPlugins from '../../src/config/index.js';
import dbPlugin from '../../src/infrastructure/database/index.js';
import routes from '../../src/interface/routes/index.js';
import { addSchemas } from '../../src/interface/schemas/index.js';
import jwt, { FastifyJWTOptions } from '@fastify/jwt';
import { fileURLToPath } from 'url';
import path from 'path';
import { PrismaClient } from '../../src/generated/prisma/index.js';
import bcrypt from 'bcrypt';
import { execSync } from 'child_process';

let prismaClient: PrismaClient | null = null;
let schemaInitialized = false;

async function initializeTestDatabase() {
  if (schemaInitialized) {
    return;
  }

  try {
    execSync('npx prisma db push --force-reset', {
      cwd: process.cwd(),
      stdio: 'pipe'
    });
    schemaInitialized = true;
  } catch (error) {
    throw error;
  }
}

export async function buildTestApp(): Promise<FastifyInstance> {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret';

  await initializeTestDatabase();

  if (prismaClient) {
    await prismaClient.$disconnect();
    prismaClient = null;
  }

  prismaClient = new PrismaClient();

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

  await app.register(import('@fastify/cors'), {
    origin: '*'
  });

  const jwtOptions: FastifyJWTOptions = {
    secret: process.env.JWT_SECRET!
  };
  await app.register(jwt, jwtOptions);

  app.decorate('authenticate', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.code(401).send({ error: 'Authentication required' });
    }
  });

  await app.register(configPlugins);
  await app.register(dbPlugin);

  try {
    const existingPlayers = await prismaClient.player.count();
    if (existingPlayers === 0) {
      const passwordHash = await bcrypt.hash('password', 10);

      for (let i = 1; i <= 5; i++) {
        await prismaClient.player.create({
          data: {
            id: i,
            alias: `testplayer${i}`,
            passwordHash,
            isTwoFactorEnabled: false
          }
        });
      }
    }
  } catch (err) {
    throw err;
  }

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

process.on('exit', async () => {
  if (prismaClient) {
    await prismaClient.$disconnect();
    prismaClient = null;
  }
});
