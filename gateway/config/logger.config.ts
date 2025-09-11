import { IncomingMessage, ServerResponse } from 'http';

const isProduction = process.env.NODE_ENV === 'production';

const loggerConfig = {
  level: process.env.LOG_LEVEL || 'info',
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
