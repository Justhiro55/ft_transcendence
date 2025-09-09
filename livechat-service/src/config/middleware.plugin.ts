import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import cors from "@fastify/cors";
import jwt, { FastifyJWTOptions, JWT } from "@fastify/jwt";
import helmetPlugin from "../infrastructure/services/helmet.plugin.js";
import fastifyRateLimit from "@fastify/rate-limit";
import fp from "fastify-plugin";

declare module "fastify" {
  interface FastifyInstance {
    jwt: JWT;
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply
    ) => Promise<void>;
  }
}

import fs from "fs";

async function middleware(app: FastifyInstance) {
  await app.register(jwt, {
    secret: {
      private: fs.readFileSync(
        process.env.JWT_PRIVATE_KEY_PATH ?? "/app/certs/jwt_private.pem"
      ),
      public: fs.readFileSync(
        process.env.JWT_PUBLIC_KEY_PATH ?? "/app/certs/jwt_public.pem"
      ),
    },
    sign: {
      expiresIn: process.env.JWT_EXPIRES_IN || "6h",
      algorithm: "RS256",
    },
    verify: {
      algorithms: ["RS256"],
    },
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
    process.exit(1);
  }

  app.addHook("onResponse", (request, reply, done) => {
    request.log.info(
      {
        method: request.method,
        url: request.url,
        headers: request.headers,
        body: request.body ?? null,
        statusCode: reply.statusCode,
      },
      "request completed"
    );
    done();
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
}

export default fp(middleware, { name: "middleware-plugin" });
