import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../utils/app.js';

describe('Health API Endpoints', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/health', () => {
    it('should return health status with services information', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/health'
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('status');
      expect(body).toHaveProperty('timestamp');
      expect(body).toHaveProperty('services');
      expect(body.services).toHaveProperty('database');
    });
  });

  describe('GET /api/health/liveness', () => {
    it('should return a 200 status code for liveness check', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/health/liveness'
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('status');
      expect(body.status).toBe('ok');
    });
  });

  describe('GET /api/health/readiness', () => {
    it('should return readiness status', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/health/readiness'
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('status');
    });
  });
});
