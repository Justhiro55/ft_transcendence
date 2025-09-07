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

  function getOrigin() : string[] {
    if (process.env.ACCEPT_ORIGIN) {
      return process.env.ACCEPT_ORIGIN?.split('');
    } else {
      return ['http://localhost:8080', 'https://localhost:8080',
        'http://127.0.0.1:8080', 'https://127.0.0.1:8080',
        'http://[::1]:8080', 'https://[::1]:8080',
      ];
    }
  }
  
  
  const start = async () => {
  await app.register(configPlugins);
  app.register(fastifyCors, {
    origin: getOrigin(),
    methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS", "PATCH"],
  });
  await registerRoutes(app);
  const port = Number(process.env.GATEWAY_PORT) || 8080;
  await app.listen({ port, host: "0.0.0.0" });
  console.log(`API Gateway listening on port ${port}`);
};

start();
