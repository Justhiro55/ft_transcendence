export interface AppConfig {
  VAULT_ADDR?: string;
  VAULT_DEV_ROOT_TOKEN_ID?: string;
  BACKEND_PORT: string;
  JWT_SECRET: string;
  DATABASE_PATH: string;
  NODE_ENV: string;
  [key: string]: string | undefined;
}

declare module 'fastify' {
  interface FastifyInstance {
    config: AppConfig;
  }
}

export {};
