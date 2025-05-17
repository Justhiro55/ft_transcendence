import { FastifyInstance } from 'fastify';

interface ConfigSchema {
  AUTH_SERVICE_PORT: string;
  JWT_SECRET: string;
  DATABASE_PATH: string;
  NODE_ENV: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  VAULT_ADDR?: string;
  VAULT_DEV_ROOT_TOKEN_ID?: string;
  [key: string]: string | undefined;
}

/**
 * Utility function to safely extract environment variable values
 */
export function getEnv(fastify: FastifyInstance, key: string): string {
  // @ts-ignore: Type definition issue with fastify-env plugin
  const value = fastify.config[key];

  if (value === undefined) {
    fastify.log.warn(`Environment variable ${key} is not set.`);
    return '';
  }

  return value;
}

/**
 * Validate required environment variables
 */
export function validateRequiredEnv(fastify: FastifyInstance): void {
  const requiredEnvVars = [
    'JWT_SECRET'
  ];

  // Only check OAuth related env vars if OAuth is enabled
  // @ts-ignore: Type definition issue with fastify-env plugin
  if (fastify.config.GOOGLE_CLIENT_ID || fastify.config.GOOGLE_CLIENT_SECRET) {
    requiredEnvVars.push('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET');
  }

  const missingVars = requiredEnvVars.filter(varName => {
    // @ts-ignore: Type definition issue with fastify-env plugin
    return !fastify.config[varName];
  });

  if (missingVars.length > 0) {
    const errorMessage = `The following required environment variables are not set: ${missingVars.join(', ')}`;
    fastify.log.error(errorMessage);
    throw new Error(errorMessage);
  }
}

/**
 * Log environment variables with sensitive information masked
 */
export function logEnvironment(fastify: FastifyInstance): void {
  const sensitiveKeys = [
    'JWT_SECRET',
    'DB_PASSWORD',
    'GOOGLE_CLIENT_SECRET',
    'VAULT_DEV_ROOT_TOKEN_ID'
  ];

  // @ts-ignore: Type definition issue with fastify-env plugin
  const envVars = { ...fastify.config } as ConfigSchema;

  // Mask sensitive information
  sensitiveKeys.forEach(key => {
    if (envVars[key]) {
      envVars[key] = '******';
    }
  });

  fastify.log.info(`Environment configuration: ${JSON.stringify(envVars, null, 2)}`);
}

export default {
  getEnv,
  validateRequiredEnv,
  logEnvironment
};
