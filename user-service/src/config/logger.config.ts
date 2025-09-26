const base = {
  service: { name: process.env.SERVICE_NAME || 'user-service' }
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
        mode : 'tcp',
        secure: true,
        reconnect: true,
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

  return loggerConfig[env];
};

export default getLoggerOptions;
