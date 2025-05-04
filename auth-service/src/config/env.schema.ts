export const schema = {
  type: 'object',
  required: ['AUTH_SERVICE_PORT', 'JWT_SECRET', 'DATABASE_PATH'],
  properties: {
    AUTH_SERVICE_PORT: {
      type: 'string',
      default: '3000'
    },
    JWT_SECRET: {
      type: 'string',
      default: 'default_jwt_secret'
    },
    DATABASE_PATH: {
      type: 'string',
      default: './database/auth-service.sqlite'
    },
    NODE_ENV: {
      type: 'string',
      default: 'development'
    }
  }
};

export default schema;
