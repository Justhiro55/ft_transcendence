export const healthCheckSchema = {
  description: 'Perform a comprehensive health check of the service and its dependencies.',
  tags: ['health'],
  response: {
    200: {
      type: 'object',
      properties: {
        status: { type: 'string' },
        timestamp: { type: 'string' },
        services: {
          type: 'object',
          properties: {
            database: { type: 'string' },
            vault: { type: 'string' }
          }
        }
      }
    },
    503: {
      type: 'object',
      properties: {
        status: { type: 'string' },
        timestamp: { type: 'string' },
        services: {
          type: 'object',
          properties: {
            database: { type: 'string' },
            vault: { type: 'string' },
            memory: { type: 'string' },
          }
        }
      }
    }
  }
};

export const livenessSchema = {
  description: 'Check if the service is running (liveness probe).',
  tags: ['health'],
  response: {
    200: {
      type: 'object',
      properties: {
        status: { type: 'string' }
      }
    }
  }
};

export const readinessSchema = {
  description: 'Check if the service is ready to accept traffic (readiness probe).',
  tags: ['health'],
  response: {
    200: {
      type: 'object',
      properties: {
        status: { type: 'string' },
        timestamp: { type: 'string' },
      }
    },
    503: {
      type: 'object',
      properties: {
        status: { type: 'string' },
        timestamp: { type: 'string' },
      }
    }
  }
};
