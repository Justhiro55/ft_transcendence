export const schema = {
  type: 'object',
  required: ['BACKEND_PORT', 'JWT_SECRET', 'DATABASE_PATH'],
  properties: {
    BACKEND_PORT: {
      type: 'string',
      description: 'Do not use default value. Must be explicitly set.'
    },
    DATABASE_PATH: {
      type: 'string'
    },
    JWT_SECRET: {
      type: 'string',
      description: 'Required for signing JWT tokens.'
    },
    JWT_EXPIRES_IN: {
      type: 'string',
      default: '1h'
    },
    ELASTICSEARCH_URL: {
      type: 'string'
    },
    KIBANA_URL: {
      type: 'string'
    },
    LOGSTASH_PORT: {
      type: 'string'
    },
    NODE_ENV: {
      type: 'string',
      default: 'development'
    },
    PONG_MAX_SCORE: {
      type: 'string',
      default: '10'
    },
    PONG_MATCH_DURATION: {
      type: 'string',
      default: '120'
    },
    LOG_LEVEL: {
      type: 'string',
      default: 'info'
    },
    LOG_FORMAT: {
      type: 'string',
      default: 'json'
    },
    TFA_ENABLED: {
      type: 'string',
      default: 'false'
    },
    DEBUG: {
      type: 'string',
      default: 'false'
    },
    SERVICE_SECRET_KEY: {
      type: 'string',
      description: 'Secret key for service-to-service authentication'
    }
  }
};

export default schema;
