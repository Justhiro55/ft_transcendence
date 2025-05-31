import fp from 'fastify-plugin';
import { FastifyPluginAsync } from 'fastify';
import prisma from './prisma/index.js';

const dbPlugin: FastifyPluginAsync = async (fastify) => {
  try {
    // Initialize Prisma client
    fastify.decorate('prisma', prisma);

    fastify.addHook('onClose', async () => {
      // Close Prisma connection
      await prisma.$disconnect();
    });

    fastify.log.info('Database connection established (Prisma)');
  } catch (err) {
    fastify.log.error('Failed to connect to database', err);
    throw err;
  }
};

export default dbPlugin;

declare module 'fastify' {
  interface FastifyInstance {
    prisma: typeof prisma;
  }
}
