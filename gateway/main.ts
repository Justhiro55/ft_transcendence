import Fastify, { FastifyRequest, FastifyReply, fastify } from "fastify";
import fastifyCors from "@fastify/cors"
import { registerRoutes } from "./interface/http/routes/registerRoutes";
import configPlugins from "./config/index";
import path from "path";
import { fileURLToPath } from "url";
import jwt, { FastifyJWTOptions, JWT } from "@fastify/jwt";
import fs from "fs";
import getLoggerOptions from "./config/logger.config";

const httpsOptions = {
  key: fs.readFileSync('/app/certs/server.key'),
  cert: fs.readFileSync('/app/certs/server.crt')
};

const app = Fastify({
  logger: getLoggerOptions(),
  https: httpsOptions,
  bodyLimit: 3145728,
});

const start = async () => {
  await app.register(configPlugins);
  await registerRoutes(app);
  const port = Number(process.env.GATEWAY_PORT) || 8080;
  await app.listen({ port, host: "0.0.0.0" });
  console.log(`API Gateway listening on port ${port}`);
};

start();
