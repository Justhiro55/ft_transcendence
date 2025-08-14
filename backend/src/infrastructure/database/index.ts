import fp from 'fastify-plugin';
import { FastifyPluginAsync } from 'fastify';
import prisma from './prisma/index.js';
import { seedDatabase } from './seed-data.js';
import { addSchemas } from '../../interface/schemas/index.js';

const dbPlugin: FastifyPluginAsync = async (fastify) => {
  try {
    fastify.decorate('prisma', prisma);

    await seedDatabase(prisma);
    addSchemas(fastify);

    fastify.addHook('onClose', async () => {
      await prisma.$disconnect();
    });

    fastify.log.info('Database connection established (Prisma)');
  } catch (err) {
    fastify.log.error(`Failed to connect to database: ${err}`);
    throw err;
  }
};

export default dbPlugin;

declare module 'fastify' {
  interface FastifyInstance {
    prisma: typeof prisma;
  }
}
