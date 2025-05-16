import fp from 'fastify-plugin';
import { FastifyPluginAsync } from 'fastify';
import { DatabaseConnection } from './connection.js';

const dbPlugin: FastifyPluginAsync = async (fastify) => {
  try {
    const db = await DatabaseConnection.getInstance();
    fastify.decorate('db', db);

    fastify.addHook('onClose', async () => {
      await DatabaseConnection.closeConnection();
    });

    fastify.log.info('Database connection established');
  } catch (err) {
    fastify.log.error('Failed to connect to database', err);
    throw err;
  }
};

export default dbPlugin;

declare module 'fastify' {
  interface FastifyInstance {
    db: any;
  }
}
