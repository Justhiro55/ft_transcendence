import fastify, { FastifyRequest, FastifyReply } from "fastify";
import configPlugins from "./config/index.js";
import dbPlugin from "./infrastructure/database/index.js";
import routes from "./interface/routes/index.js";
import path from "path";
import { fileURLToPath } from "url";
import { addSchemas } from "./interface/schemas/index.js";
import cors from "@fastify/cors";
import jwt, { FastifyJWTOptions, JWT } from '@fastify/jwt';
import { VaultService } from "./infrastructure/services/vault.service.js";
import helmetPlugin from "./infrastructure/services/helmet.plugin.js";
import fs from "fs";
import fastifyCompress from "@fastify/compress";
import fastifyRateLimit from "@fastify/rate-limit";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const httpsOptions = {
  key: fs.readFileSync('/app/certs/server.key'),
  cert: fs.readFileSync('/app/certs/server.crt')
};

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

// 에러 핸들러 추가: 유효성 검증 오류에 대한 상세 메시지 제공
app.setErrorHandler((error, request, reply) => {
  if (error.validation) {
    // 유효성 검증 오류 처리
    return reply.status(400).send({
      error: '유효성 검증 실패',
      details: error.validation,
      message: error.message
    });
  }

  // 기본 에러 처리
  request.log.error(error);
  return reply.status(error.statusCode || 500).send({
    error: error.name || '서버 오류',
    message: error.message || '알 수 없는 오류가 발생했습니다'
  });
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

    await app.register(fastifyCompress);

    await app.register(fastifyRateLimit, {
      max: 100,
      timeWindow: '1 minute'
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

    await app.register(routes, { prefix: '/api' });

    await app.ready();

    const port = parseInt(process.env.BACKEND_PORT || '3000', 10);
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 Auth Service is running on https://localhost:${port}`);
    console.log(`📚 API Documentation available at https://localhost:${port}/documentation`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
