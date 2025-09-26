const base = {
  service: { name: process.env.SERVICE_NAME || 'pingpong-service' }
};

const loggerConfig = {
  production: {
    level: process.env.LOG_LEVEL || 'info',
    base,
    transport: {
      target: 'pino-socket',
      options: {
        address: process.env.LOGSTASH_HOST || 'logstash',
        port: process.env.LOGSTASH_PORT ? parseInt(process.env.LOGSTASH_PORT, 10) : 5044,
        mode: 'tcp',
        secure: true,
        reconnect: true,
        timeout: 3000,
      },
    },
  },
  development: {
    level: process.env.LOG_LEVEL || 'debug',
    base,
    transport: {
      target: 'pino-pretty',
      options: {
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
        sync: false,
      },
    },
  },
};

type Env = 'production' | 'development';

export const getLoggerOptions = () => {
  const env = (process.env.NODE_ENV as Env) || 'development';

  if (process.env.NODE_ENV === 'test') {
    return false;
  }

  // Fallback to console logging if transport fails
  try {
    return loggerConfig[env];
  } catch (error) {
    console.warn('Logger transport failed, falling back to console logging');
    return {
      level: process.env.LOG_LEVEL || 'info',
      transport: {
        target: 'pino-pretty',
        options: {
          translateTime: 'HH:MM:ss Z',
          ignore: 'pid,hostname',
          sync: false,
        },
      },
    };
  }
};

export default getLoggerOptions;
