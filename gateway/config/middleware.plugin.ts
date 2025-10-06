import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import cors from "@fastify/cors";
import jwt, { FastifyJWTOptions, JWT } from "@fastify/jwt";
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

function getOrigin() : string[] {
  if (process.env.ACCEPT_ORIGIN) {
    return process.env.ACCEPT_ORIGIN?.split(',');
  } else {
    return ['http://localhost', 'https://localhost',
      'http://127.0.0.1', 'https://127.0.0.1',
      'http://[::1]', 'https://[::1]:8080',
    ];
  }
}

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
    origin: getOrigin(),
    methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS", "PATCH"],
    credentials: true,
  });

  await app.register(fastifyRateLimit, {
    max: 10000,
    timeWindow: "1 minute",
  });

  app.addHook("onResponse", (request, reply, done) => {
    const rawBody = (request.body as unknown) ?? null;
    let safeBody: unknown = null;
    if (rawBody && typeof rawBody === "object") {
      try {
        safeBody = JSON.parse(JSON.stringify(rawBody));
      } catch {
        safeBody = "[unserializable]";
      }
    } else {
      safeBody = rawBody;
    }

    request.log.info(
      {
        method: request.method,
        url: request.url,
        headers: request.headers,
        body: safeBody,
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
