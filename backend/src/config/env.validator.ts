import { FastifyInstance } from 'fastify';

interface ConfigSchema {
  BACKEND_PORT: string;
  JWT_SECRET: string;
  DATABASE_PATH: string;
  NODE_ENV: string;
  VAULT_ADDR?: string;
  VAULT_DEV_ROOT_TOKEN_ID?: string;
  JWT_EXPIRES_IN?: string;
  ELASTICSEARCH_URL?: string;
  KIBANA_URL?: string;
  LOGSTASH_PORT?: string;
  PROMETHEUS_URL?: string;
  GRAFANA_URL?: string;
  WAF_ENABLED?: string;
  PONG_MAX_SCORE?: string;
  PONG_MATCH_DURATION?: string;
  LOG_LEVEL?: string;
  LOG_FORMAT?: string;
  TFA_ENABLED?: string;
  DEBUG?: string;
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
    'BACKEND_PORT',
    'JWT_SECRET',
    'DATABASE_PATH'
  ];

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
