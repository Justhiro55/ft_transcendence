export interface AppConfig {
  BACKEND_PORT: string;
  JWT_SECRET: string;
  NODE_ENV: string;
  [key: string]: string | undefined;
}

declare module 'fastify' {
  interface FastifyInstance {
    config: AppConfig;
  }
}

export {};
