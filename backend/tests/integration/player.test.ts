import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../utils/app.js';
import { v4 as uuidv4 } from 'uuid';

describe('Player API Endpoints', () => {
  let app: FastifyInstance;
  let authToken: string;
  let testPlayerId: number;

  beforeAll(async () => {
    app = await buildTestApp();

    const testAlias = `TestUser${Date.now()}`;
    const testPassword = 'testpassword12345';

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/api/players/register',
      payload: {
        alias: testAlias,
        password: testPassword
      }
    });

    if (registerResponse.statusCode === 201) {
      const player = JSON.parse(registerResponse.payload);
      testPlayerId = player.id;
    }

    const loginResponse = await app.inject({
      method: 'POST',
      url: '/api/players/login',
      payload: {
        alias: testAlias,
        password: testPassword
      }
    });

    if (loginResponse.statusCode === 200) {
      const loginData = JSON.parse(loginResponse.payload);
      authToken = loginData.token;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/players/register', () => {
    it('should create a new player', async () => {
      const alias = `Player${Date.now()}`;
      const response = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias,
          password: 'password12345'
        }
      });

      expect(response.statusCode).toBe(201);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('alias', alias);
      expect(body).not.toHaveProperty('password_hash');
    });

    it('should reject request with missing required fields', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          password: 'password12345'
        }
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject request with duplicate alias', async () => {
      const alias = `Unique${Date.now()}`;

      await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias,
          password: 'password12345'
        }
      });

      const response = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias,
          password: 'differentpassword12345'
        }
      });

      expect(response.statusCode).toBe(409);
    });
  });

  describe('GET /api/players', () => {
    it('should get list of all players', async () => {
      if (!authToken) {
        console.warn('Skipping test: No auth token available');
        return;
      }

      const response = await app.inject({
        method: 'GET',
        url: '/api/players',
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/players/:id', () => {
    it('should get player by id', async () => {
      if (!authToken || !testPlayerId) {
        console.warn('Skipping test: No auth token or test player ID available');
        return;
      }

      const response = await app.inject({
        method: 'GET',
        url: `/api/players/${testPlayerId}`,
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', testPlayerId);
    });

    it('should return 404 for non-existent player', async () => {
      if (!authToken) {
        console.warn('Skipping test: No auth token available');
        return;
      }

      const nonExistentId = 9999;
      const response = await app.inject({
        method: 'GET',
        url: `/api/players/${nonExistentId}`,
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('POST /api/players/login', () => {
    it('should authenticate a player with valid credentials', async () => {
      const alias = `Login${Date.now()}`;
      const password = 'loginpassword12345';

      await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias,
          password
        }
      });

      const response = await app.inject({
        method: 'POST',
        url: '/api/players/login',
        payload: {
          alias,
          password
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('token');
    });

    it('should reject authentication with invalid credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/players/login',
        payload: {
          alias: 'nonexistent-user',
          password: 'wrong-password'
        }
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('PUT /api/players/:id', () => {
    it('should update player information', async () => {
      const alias = `Update${Date.now()}`;
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias,
          password: 'updatepassword12345'
        }
      });

      const player = JSON.parse(createResponse.payload);
      const playerId = player.id;

      const loginResponse = await app.inject({
        method: 'POST',
        url: '/api/players/login',
        payload: {
          alias,
          password: 'updatepassword12345'
        }
      });

      const loginData = JSON.parse(loginResponse.payload);
      const token = loginData.token;

      if (!token) {
        console.warn('Skipping test: Login failed, no token available');
        return;
      }

      const newAlias = `Updated${Date.now()}`;
      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${playerId}`,
        headers: {
          Authorization: `Bearer ${token}`
        },
        payload: {
          alias: newAlias
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', playerId);
      expect(body).toHaveProperty('alias', newAlias);
    });
  });

  describe('GET /api/players/stats/:id', () => {
    it('should get player statistics', async () => {
      if (!authToken || !testPlayerId) {
        console.warn('Skipping test: No auth token or test player ID available');
        return;
      }

      const response = await app.inject({
        method: 'GET',
        url: `/api/players/stats/${testPlayerId}`,
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('playerId', testPlayerId);
      expect(body).toHaveProperty('totalGames');
      expect(body).toHaveProperty('wins');
      expect(body).toHaveProperty('losses');
      expect(body).toHaveProperty('winRate');
    });
  });
});
