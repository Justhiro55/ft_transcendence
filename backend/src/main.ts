import fastify, { FastifyRequest, FastifyReply } from "fastify";
import configPlugins from "./config/index.js";
import dbPlugin from "./infrastructure/database/index.js";
import autoload from "@fastify/autoload";
import path from "path";
import { fileURLToPath } from "url";
import { addSchemas } from "./interface/schemas/index.js";
import cors from "@fastify/cors";
import jwt, { FastifyJWTOptions, JWT } from '@fastify/jwt';
import { VaultService } from "./infrastructure/services/vault.service.js";
import helmetPlugin from "./infrastructure/services/helmet.plugin.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

declare module 'fastify' {
  interface FastifyInstance {
    config: {
      BACKEND_PORT: string;
      JWT_SECRET: string;
      DATABASE_PATH: string;
      NODE_ENV: string;
      [key: string]: string | undefined;
    },
    vault: VaultService;
    jwt: JWT;
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

const app = fastify({
  logger: true,
  ajv: {
    customOptions: {
      removeAdditional: 'all',
      useDefaults: true,
      coerceTypes: false,
      allErrors: true
    }
  }
});

const start = async () => {
  try {
    await app.register(configPlugins);

    await app.register(jwt, {
      secret: app.config.JWT_SECRET || 'supersecret'
    } as FastifyJWTOptions);

    app.decorate("authenticate", async function (request: FastifyRequest, reply: FastifyReply) {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    });

    await app.register(cors, {
      origin: true,
      methods: ['GET', 'PUT', 'POST', 'DELETE', 'OPTIONS'],
      credentials: true
    });

    try {
      await app.register(helmetPlugin, {
        contentSecurityPolicy: process.env.NODE_ENV === 'development' ? false : undefined
      });
    } catch (helmetErr) {
      app.log.error(`Failed to register Helmet plugin, continuing with reduced security: ${helmetErr}`);
    }

    await app.register(dbPlugin);

    addSchemas(app);

    const routesPath = path.join(__dirname, 'interface', 'routes');

    await app.register(autoload, {
      dir: routesPath,
      dirNameRoutePrefix: true,
      options: { prefix: '/api' },
      maxDepth: 1,
      ignorePattern: /.*\.(?:spec|test|d)\.ts/
    });

    await app.ready();

    const port = parseInt(process.env.BACKEND_PORT || '3000', 10);
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 Auth Service is running on http://localhost:${port}`);
    console.log(`📚 API Documentation available at http://localhost:${port}/documentation`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
