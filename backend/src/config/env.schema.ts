export const schema = {
  type: 'object',
  required: ['AUTH_SERVICE_PORT', 'JWT_SECRET'],
  properties: {
    // Server Configuration
    AUTH_SERVICE_PORT: {
      type: 'string',
      default: '3000'
    },

    // Database Configuration
    DB_USER: {
      type: 'string',
      default: 'postgres'
    },
    DB_PASSWORD: {
      type: 'string',
      default: 'postgres'
    },
    DB_NAME: {
      type: 'string',
      default: 'pong'
    },
    DB_PORT: {
      type: 'string',
      default: '5432'
    },
    DB_HOST: {
      type: 'string',
      default: 'database'
    },
    DATABASE_PATH: {
      type: 'string',
      default: './database/backend.sqlite'
    },

    // JWT Configuration
    JWT_SECRET: {
      type: 'string'
    },
    JWT_EXPIRES_IN: {
      type: 'string',
      default: '7d'
    },

    // OAuth Configuration (Google)
    GOOGLE_CLIENT_ID: {
      type: 'string'
    },
    GOOGLE_CLIENT_SECRET: {
      type: 'string'
    },
    GOOGLE_CALLBACK_URL: {
      type: 'string',
      default: 'http://localhost:3000/api/auth/google/callback'
    },

    // Vault Configuration
    VAULT_DEV_ROOT_TOKEN_ID: {
      type: 'string',
      default: 'root'
    },
    VAULT_ADDR: {
      type: 'string',
      default: 'http://vault:8200'
    },

    // ELK Stack Configuration
    ELASTICSEARCH_URL: {
      type: 'string',
      default: 'http://elasticsearch:9200'
    },
    KIBANA_URL: {
      type: 'string',
      default: 'http://kibana:5601'
    },
    LOGSTASH_PORT: {
      type: 'string',
      default: '5044'
    },

    // Monitoring Configuration
    PROMETHEUS_URL: {
      type: 'string',
      default: 'http://prometheus:9090'
    },
    GRAFANA_URL: {
      type: 'string',
      default: 'http://grafana:3001'
    },

    // Security Configuration
    WAF_ENABLED: {
      type: 'string',
      default: 'true'
    },
    NODE_ENV: {
      type: 'string',
      default: 'development'
    },

    // Game Configuration
    PONG_MAX_SCORE: {
      type: 'string',
      default: '11'
    },
    PONG_MATCH_DURATION: {
      type: 'string',
      default: '300'
    },

    // Logging Configuration
    LOG_LEVEL: {
      type: 'string',
      default: 'info'
    },
    LOG_FORMAT: {
      type: 'string',
      default: 'json'
    },

    // Two-Factor Authentication Configuration
    TFA_ENABLED: {
      type: 'string',
      default: 'true'
    },

    // Development Tools
    DEBUG: {
      type: 'string',
      default: 'false'
    }
  }
};

export default schema;
