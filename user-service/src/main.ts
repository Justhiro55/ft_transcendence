import fastify, { FastifyRequest, FastifyReply } from "fastify";
import configPlugins from "./config/index.js";
import dbPlugin from "./infrastructure/database/index.js";
import routes from "./interface/routes/index.js";
import path from "path";
import { fileURLToPath } from "url";
import { addSchemas } from "./interface/schemas/index.js";
import cors from "@fastify/cors";
import jwt, { FastifyJWTOptions, JWT } from "@fastify/jwt";
import { VaultService } from "./infrastructure/services/vault.service.js";
import helmetPlugin from "./infrastructure/services/helmet.plugin.js";
import fs from "fs";
import fastifyCompress from "@fastify/compress";
import fastifyRateLimit from "@fastify/rate-limit";
import "./types/config.js";
import getLoggerOptions from "./config/logger.config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const loggerOptions = getLoggerOptions();

const httpsOptions = {
  key: fs.readFileSync("/app/certs/server.key"),
  cert: fs.readFileSync("/app/certs/server.crt"),
};

declare module "fastify" {
  interface FastifyInstance {
    vault: VaultService;
    jwt: JWT;
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply
    ) => Promise<void>;
  }
}

const app = fastify({
  logger: loggerOptions,
  ajv: {
    customOptions: {
      removeAdditional: "all",
      useDefaults: true,
      coerceTypes: true,
      allErrors: true,
    },
  },
});

app.setErrorHandler((error, request, reply) => {
  if (error.validation) {
    return reply.status(400).send({
      error: "Validation Failed",
      details: error.validation,
      message: error.message,
    });
  }

  return reply.status(error.statusCode || 500).send({
    error: error.name || "Server Error",
    message: error.message || "An unknown error occurred",
  });
});

const start = async () => {
  try {
    await app.register(configPlugins);

    await app.register(jwt, {
      secret: {
        private: fs.readFileSync(process.env.JWT_PRIVATE_KEY_PATH ?? '/app/jwt_certs/private.pem'),
        public: fs.readFileSync(process.env.JWT_PUBLIC_KEY_PATH ?? '/app/jwt_certs/public.pem')
      },
      sign: {
        expiresIn: app.config.JWT_EXPIRES_IN || "6h",
        algorithm: 'RS256'
      },
      verify: {
        algorithms: ['RS256']
      }
    } as FastifyJWTOptions);

    app.decorate(
      "authenticate",
      async function (request: FastifyRequest, reply: FastifyReply) {
        try {
          await request.jwtVerify();
        } catch (err) {
          reply.send(err);
        }
      }
    );

    await app.register(cors, {
      origin: true,
      methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS", "PATCH"],
      credentials: true,
    });

    await app.register(fastifyRateLimit, {
      max: process.env.NODE_ENV === "development" ? 1000 : 100,
      timeWindow: "1 minute",
    });

    try {
      await app.register(helmetPlugin, {
        contentSecurityPolicy:
          process.env.NODE_ENV === "development" ? false : undefined,
      });
    } catch (helmetErr) {
      console.error(helmetErr);
      process.exit(1);
    }

    await app.register(dbPlugin);

    addSchemas(app);

    await app.register(routes, { prefix: "/api" });

    await app.ready();

    const port = parseInt(process.env.BACKEND_PORT || "3000", 10);
    await app.listen({ port, host: "0.0.0.0" });
  } catch (err) {
    // エラー内容のみ必ず出力
    console.error("Fatal error in user-service:", err);
    if (err instanceof Error && err.stack) {
      console.error(err.stack);
    }
    process.exit(1);
  }
};

start();
