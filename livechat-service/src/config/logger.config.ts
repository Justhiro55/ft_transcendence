const isProduction = process.env.NODE_ENV === 'production';

const base = {
  service: { name: process.env.SERVICE_NAME || 'livechat-service' }
};

const loggerConfig = isProduction
  ? {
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
        },
      }
    }
  : {
      level: process.env.LOG_LEVEL || 'info',
      base,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'yyyy-mm-dd HH:MM:ss.l',
        },
      }
    };

export const getLoggerOptions = () => {
  if (process.env.NODE_ENV === 'test') {
    return false;
  }
  return loggerConfig;
};

export default getLoggerOptions;
