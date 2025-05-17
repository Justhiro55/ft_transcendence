import fastify from "fastify";
import configPlugins from "./config/index.js";
import dbPlugin from "./infrastructure/database/index.js";
import autoload from "@fastify/autoload";
import path from "path";
import { fileURLToPath } from "url";
import { addSchemas } from "./interface/schemas/index.js";
import cors from "@fastify/cors";
import { VaultService } from "./infrastructure/services/vault.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

declare module 'fastify' {
  interface FastifyInstance {
    config: {
      AUTH_SERVICE_PORT: string;
      JWT_SECRET: string;
      DATABASE_PATH: string;
      NODE_ENV: string;
      [key: string]: string | undefined;
    },
    vault: VaultService;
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

const registerVaultPlugin = async (fastifyInstance: typeof app) => {
  if (fastifyInstance.hasDecorator('vault')) {
    return;
  }

  try {
    const vault = new VaultService(fastifyInstance);
    const initialized = await vault.initialize();

    fastifyInstance.decorate('vault', vault);

    if (initialized) {
      fastifyInstance.log.info('Vault service initialized successfully');
    } else {
      fastifyInstance.log.warn('Vault service is not available, using environment variables instead');
    }
  } catch (err) {
    fastifyInstance.log.error(`Vault initialization error: ${err}`);
    if (!fastifyInstance.hasDecorator('vault')) {
      const dummyVault = new VaultService(fastifyInstance);
      fastifyInstance.decorate('vault', dummyVault);
      fastifyInstance.log.warn('Using dummy Vault service, falling back to environment variables');
    }
  }
};

const start = async () => {
  try {
    await app.register(configPlugins);

    await app.register(cors, {
      origin: true,
      methods: ['GET', 'PUT', 'POST', 'DELETE', 'OPTIONS'],
      credentials: true
    });

    await app.register(dbPlugin);

    try {
      await registerVaultPlugin(app);
    } catch (vaultErr) {
      app.log.error(`Failed to register Vault plugin, continuing without Vault: ${vaultErr}`);
    }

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
