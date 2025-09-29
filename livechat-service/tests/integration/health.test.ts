import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildTestApp } from '../../utils/app.js';

let app: any;

describe('Health API Endpoints', () => {
  beforeAll(async () => {
    app = await buildTestApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/health should return 200', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/health'
    });
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.payload).status).toBe('healthy');
  });

  it('GET /api/health/liveness should return 200', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/health/liveness'
    });
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.payload).status).toBe('ok');
  });

  it('GET /api/health/readiness should return 200', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/health/readiness'
    });
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.payload).status).toBe('ready');
  });
});
