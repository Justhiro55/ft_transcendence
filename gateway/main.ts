// gateway/main.ts

import Fastify, { FastifyRequest, FastifyReply } from "fastify";
import { registerRoutes } from "./interface/http/routes/registerRoutes";
import path from "path";
import { fileURLToPath } from "url";
import jwt, { FastifyJWTOptions, JWT } from "@fastify/jwt";
import fs from "fs";

const app = Fastify({ logger: true });

const start = async () => {

  await registerRoutes(app);
  const port = Number(process.env.GATEWAY_PORT) || 8080;
  await app.listen({ port, host: "0.0.0.0" });
  console.log(`API Gateway listening on port ${port}`);
};

start();
