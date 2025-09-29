import fastify, { FastifyInstance } from 'fastify';
import configPlugins from '../../src/config/index.ts';
import dbPlugin from '../../src/infrastructure/database/index.ts';
import routes from '../../src/interface/routes/index.ts';
import { addSchemas } from '../../src/interface/schemas/index.ts';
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

  // Disconnect existing Prisma client before creating a new one for a fresh test app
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

  // Register plugins in the correct order
  await app.register(configPlugins);
  await app.register(dbPlugin);

  // Seeding common test data: a user and a tournament for players
  try {
    const existingUsers = await prismaClient.user.count();
    if (existingUsers === 0) {
      await prismaClient.user.create({
        data: {
          email: 'testuser@example.com',
          passwordHash: await bcrypt.hash('password', 10),
          isTwoFactorEnabled: false,
        },
      });
    }

    const existingTournaments = await prismaClient.tournament.count();
    if (existingTournaments === 0) {
      await prismaClient.tournament.create({
        data: {
          name: 'Default Test Tournament',
          status: 'pending',
        },
      });
    }

    const existingPlayers = await prismaClient.player.count();
    if (existingPlayers === 0) {
      const defaultUser = await prismaClient.user.findFirst();
      const defaultTournament = await prismaClient.tournament.findFirst();

      if (defaultUser && defaultTournament) {
        for (let i = 1; i <= 5; i++) {
          await prismaClient.player.create({
            data: {
              alias: `testplayer${i}`,
              tournamentId: defaultTournament.id,
              userId: defaultUser.id,
            },
          });
        }
      }
    }
  } catch (err) {
    console.error("Error seeding common test data: ", err);
  }

  addSchemas(app);
  await app.register(routes, { prefix: '/api' });
  await app.ready();

  return app;
}

export async function closeTestApp() {
  if (prismaClient) {
    await prismaClient.$disconnect();
    prismaClient = null;
  }
  schemaInitialized = false;
}

// No longer needed if each test gets a fresh app and closes it.
process.on('exit', async () => {
  await closeTestApp();
});
