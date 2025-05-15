import fastify from "fastify";
import configPlugins from "./config";
import dbPlugin from "./infrastructure/database";
import autoload from "@fastify/autoload";
import path from "path";
import { fileURLToPath } from "url";
import { addSchemas } from "./interface/schemas";
import cors from "@fastify/cors";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

declare module 'fastify' {
  interface FastifyInstance {
    config: {
      AUTH_SERVICE_PORT: string;
      JWT_SECRET: string;
      DATABASE_PATH: string;
      NODE_ENV: string;
    }
  }
}

const app = fastify({
  logger: true,
  ajv: {
    customOptions: {
      removeAdditional: false,
      useDefaults: true,
      coerceTypes: true,
      allErrors: true
    }
  }
});

const start = async () => {
  try {
    await app.register(configPlugins);

    await app.register(cors, {
      origin: true,
      methods: ['GET', 'PUT', 'POST', 'DELETE', 'OPTIONS'],
      credentials: true
    });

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

    const port = parseInt(process.env.AUTH_SERVICE_PORT || '3000', 10);
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 Auth Service is running on http://localhost:${port}`);
    console.log(`📚 API Documentation available at http://localhost:${port}/documentation`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
