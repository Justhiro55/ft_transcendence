import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fp from 'fastify-plugin';

const swaggerPlugin: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  await fastify.register(swagger, {
    openapi: {
      info: {
        title: 'ft_transcendence Pong Tournament API',
        description: `API documentation for the ft_transcendence Pong tournament system.`,
        version: '2.0.0',
      },
      servers: [
        {
          url: `https://localhost:${process.env.BACKEND_PORT || '3000'}/api`,
          description: 'Development Server (HTTPS)'
        }
      ],
      tags: [
        {
          name: 'tournaments',
          description: 'Tournament management endpoints - Create, manage, and run Pong tournaments with sequential match progression'
        },
        {
          name: 'games',
          description: 'Game management endpoints - Create, start, and manage individual Pong games'
        },
        {
          name: 'players',
          description: 'Player management endpoints - Register and manage tournament participants'
        },
        {
          name: 'users',
          description: 'User authentication and profile management endpoints'
        },
        {
          name: 'health',
          description: 'Health check endpoints for monitoring service status'
        },
        {
          name: 'matchmaking',
          description: 'Matchmaking and queue management endpoints'
        }
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'JWT token obtained from login endpoint'
          }
        },
        schemas: {
          Tournament: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              name: { type: 'string' },
              status: { type: 'string', enum: ['registration', 'ongoing', 'finished'] },
              currentRound: { type: 'number' },
              winnerId: { type: 'number', nullable: true },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' }
            }
          },
          Game: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: { type: 'string', enum: ['waiting', 'playing', 'finished'] },
              players: { type: 'array', items: { type: 'number' } },
              winner: { type: 'number', nullable: true },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' }
            }
          },
          Player: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              alias: { type: 'string' },
              userId: { type: 'number', nullable: true },
              displayName: { type: 'string' }
            }
          },
          Match: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              round: { type: 'number' },
              status: { type: 'string', enum: ['waiting', 'playing', 'finished'] },
              winnerId: { type: 'number', nullable: true },
              players: { type: 'array', items: { $ref: '#/components/schemas/Player' } }
            }
          },
          Error: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' },
              statusCode: { type: 'number' }
            }
          }
        }
      }
    }
  });

  await fastify.register(swaggerUi, {
    routePrefix: '/documentation',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true
    },
    staticCSP: true,
    transformStaticCSP: (header) => header
  });
};

export default fp(swaggerPlugin, {
  name: 'swagger-plugin',
  dependencies: ['config-plugin']
});
