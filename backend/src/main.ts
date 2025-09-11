import fastify from "fastify";
import configPlugins from "./config/index.js";
import dbPlugin from "./infrastructure/database/index.js";
import routes from "./interface/routes/index.js";
import "./types/config.js";
import getLoggerOptions from "./config/logger.config.js";
import fs from "fs";

const loggerOptions = getLoggerOptions();

const httpsOptions = {
  key: fs.readFileSync('/app/certs/server.key'),
  cert: fs.readFileSync('/app/certs/server.crt')
};

const app = fastify({
  logger: getLoggerOptions(),
  disableRequestLogging: true,
  https: httpsOptions,
  ajv: {
    customOptions: {
      removeAdditional: true,
      useDefaults: true,
      coerceTypes: true,
      allErrors: true
    }
  }
});

const start = async () => {
  try {
    await app.register(configPlugins);
    await app.register(dbPlugin);
    
    // Register WebSocket plugin first
    await app.register(import('@fastify/websocket'));
    
    // Register WebSocket routes
    await app.register((await import('./interface/routes/websocketRoutes.js')).default);
    
    // Register API routes with prefix
    await app.register(routes, { prefix: '/api' });

    await app.ready();

    const port = parseInt(process.env.BACKEND_PORT || '3000', 10);
    await app.listen({ port, host: '0.0.0.0' });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
