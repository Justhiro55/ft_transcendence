import { FastifyInstance } from 'fastify';

export * from './gameSchemas.js';
export * from './playerSchemas.js';
export * from './healthSchemas.js';
export * from './tournamentSchemas.js';
export * from './matchmakingSchemas.js';
export * from './userSchemas.js';

export const addSchemas = (fastify: FastifyInstance<any, any, any, any>) => {
};
