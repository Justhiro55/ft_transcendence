import fastify, { FastifyRequest, FastifyReply } from "fastify";
import websocket from "@fastify/websocket"
import configPlugins from "./config/index.js";
import dbPlugin from "./infrastructure/database/index.js";
import routes from "./interface/routes/index.js";
import path from "path";
import { fileURLToPath } from "url";
import { addSchemas } from "./interface/schemas/index.js";
import cors from "@fastify/cors";
import jwt, { FastifyJWTOptions, JWT } from '@fastify/jwt';
import helmetPlugin from "./infrastructure/services/helmet.plugin.js";
import fs from "fs";
import fastifyCompress from "@fastify/compress";
import fastifyRateLimit from "@fastify/rate-limit";
import "./types/config.js";
import getLoggerOptions from "./config/logger.config.js";
import { getSystemJwtManager } from "./infrastructure/services/SystemJwtManager.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const loggerOptions = getLoggerOptions();

const httpsOptions = {
  key: fs.readFileSync('/app/certs/server.key'),
  cert: fs.readFileSync('/app/certs/server.crt')
};

declare module 'fastify' {
  interface FastifyInstance {
    jwt: JWT;
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    authenticateByQuery: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

const app = fastify({
  logger: loggerOptions,
  disableRequestLogging: true,
  https: httpsOptions,
  ajv: {
    customOptions: {
      removeAdditional: 'all',
      useDefaults: true,
      coerceTypes: true,
      allErrors: true
    }
  }
});

app.setErrorHandler((error, request, reply) => {
  if (error.validation) {
    return reply.status(400).send({
      error: 'Validation Failed',
      details: error.validation,
      message: error.message
    });
  }

  return reply.status(error.statusCode || 500).send({
    error: error.name || 'Server Error',
    message: error.message || 'An unknown error occurred'
  });
});

const start = async () => {
  try {
    await app.register(configPlugins);

    await app.register(jwt, {
      secret: {
        public: fs.readFileSync(process.env.JWT_PUBLIC_KEY_PATH ?? '/app/certs/jwt_public.pem')
      },
      verify: {
        algorithms: ['RS256']
      }
    } as FastifyJWTOptions);

    app.decorate("authenticate", async function (request: FastifyRequest, reply: FastifyReply) {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    });


    app.decorate('user', {});
    app.decorate("authenticateByQuery", async function (request: FastifyRequest, reply: FastifyReply) {
      try {
        const query = request.query as {token?: string};
        const token = query.token;
        if (!token) {
          throw new Error();
        }
        const credential = await app.jwt.verify(token);
        request.user = credential;
      } catch (err) {
        reply.code(403).send(err);
      }
    });

    await app.register(cors, {
      origin: true,
      methods: ['GET', 'PUT', 'POST', 'DELETE', 'OPTIONS', 'PATCH'],
      credentials: true
    });



    await app.register(fastifyRateLimit, {
      max: process.env.NODE_ENV === 'development' ? 1000 : 100,
      timeWindow: '1 minute'
    });

    try {
      await app.register(helmetPlugin, {
        contentSecurityPolicy: process.env.NODE_ENV === 'development' ? false : undefined
      });
    } catch (helmetErr) {
      app.log.error(helmetErr, 'Failed to register helmet plugin');
      await gracefulShutdown();
    }

    await app.register(dbPlugin);

    addSchemas(app);

    await app.register(websocket);

    await app.register(routes, { prefix: '/api' });

    // System JWT Manager will be initialized lazily when first needed
    app.log.info('System JWT Manager will be initialized on first use');

    await app.ready();

    const port = parseInt(process.env.BACKEND_PORT || '3000', 10);
    await app.listen({ port, host: '0.0.0.0' }, (err) => {
      console.log('listen on', port);
    });
  } catch (err) {
    app.log.error(err, 'Failed to start server');
    await gracefulShutdown();
  }
};

// Graceful shutdown function
const gracefulShutdown = async () => {
  try {
    if (app) {
      await app.close();
    }
    process.exit(1);
  } catch (error) {
    console.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

// Handle termination signals
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

start();
