import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../utils/app.js';

describe('Player API Endpoints (User-Player Separation)', () => {
  let app: FastifyInstance;
  let authToken: string | null = null;
  let testUserId: number;
  let testPlayerIds: number[] = [];

  const generateTestEmail = (prefix: string = 'test'): string => {
    return `${prefix}${Date.now()}@example.com`;
  };

  const generateSafeRandomString = (length: number = 8): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  beforeAll(async () => {
    app = await buildTestApp();
    console.log('Setting up player-user separation tests...');

    const testEmail = generateTestEmail('playertest');
    const testPassword = 'password12345';

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/api/users/register',
      payload: {
        email: testEmail,
        password: testPassword
      }
    });

    expect(registerResponse.statusCode).toBe(201);
    const registerBody = JSON.parse(registerResponse.payload);
    testUserId = registerBody.userId;

    const loginResponse = await app.inject({
      method: 'POST',
      url: '/api/users/login',
      payload: {
        email: testEmail,
        password: testPassword
      }
    });

    expect(loginResponse.statusCode).toBe(200);
    const loginBody = JSON.parse(loginResponse.payload);
    authToken = loginBody.token;

    console.log('User authentication setup complete for player tests');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/players', () => {
    it('should create a new player profile', async () => {
      const uniqueAlias = `p${Date.now().toString().slice(-8)}${generateSafeRandomString(3)}`;

      const response = await app.inject({
        method: 'POST',
        url: '/api/players',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: uniqueAlias
        }
      });

      expect(response.statusCode).toBe(201);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('message', 'Player created successfully');
      expect(body).toHaveProperty('player');
      expect(body.player).toHaveProperty('id');
      expect(body.player).toHaveProperty('alias', uniqueAlias);
      expect(body.player).toHaveProperty('userId', testUserId);

      testPlayerIds.push(body.player.id);
    });

    it('should reject player creation without authentication', async () => {
      const uniqueAlias = `n${Date.now().toString().slice(-8)}`;

      const response = await app.inject({
        method: 'POST',
        url: '/api/players',
        payload: {
          alias: uniqueAlias
        }
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject player creation with duplicate alias', async () => {
      const duplicateAlias = `d${Date.now().toString().slice(-8)}`;

      const firstResponse = await app.inject({
        method: 'POST',
        url: '/api/players',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: duplicateAlias
        }
      });

      expect(firstResponse.statusCode).toBe(201);
      const firstPlayer = JSON.parse(firstResponse.payload);
      testPlayerIds.push(firstPlayer.player.id);

      const secondResponse = await app.inject({
        method: 'POST',
        url: '/api/players',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: duplicateAlias
        }
      });

      expect(secondResponse.statusCode).toBe(409);

      const body = JSON.parse(secondResponse.payload);
      expect(body).toHaveProperty('error');
    });

    it('should reject player creation with invalid alias', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/players',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: ''
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/players', () => {
    it('should get list of all players (no auth required)', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/players'
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(0);

      if (body.length > 0) {
        expect(body[0]).toHaveProperty('id');
        expect(body[0]).toHaveProperty('alias');
        expect(body[0]).toHaveProperty('userId');
      }
    });
  });

  describe('GET /api/players/:id', () => {
    it('should get specific player by ID (no auth required)', async () => {
      if (testPlayerIds.length === 0) {
        const uniqueAlias = `g${Date.now().toString().slice(-8)}`;
        const createResponse = await app.inject({
          method: 'POST',
          url: '/api/players',
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            alias: uniqueAlias
          }
        });
        const createBody = JSON.parse(createResponse.payload);
        testPlayerIds.push(createBody.player.id);
      }

      const playerId = testPlayerIds[0];
      const response = await app.inject({
        method: 'GET',
        url: `/api/players/${playerId}`
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('id', playerId);
      expect(body).toHaveProperty('alias');
      expect(body).toHaveProperty('userId', testUserId);
    });

    it('should return 404 for non-existent player', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/players/99999'
      });

      expect(response.statusCode).toBe(404);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });
  });

  describe('PUT /api/players/:id', () => {
    it('should update player alias', async () => {
      if (testPlayerIds.length === 0) {
        const uniqueAlias = `u${Date.now().toString().slice(-8)}`;
        const createResponse = await app.inject({
          method: 'POST',
          url: '/api/players',
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            alias: uniqueAlias
          }
        });
        const createBody = JSON.parse(createResponse.payload);
        testPlayerIds.push(createBody.player.id);
      }

      const playerId = testPlayerIds[0];
      const newAlias = `up${Date.now().toString().slice(-7)}`;

      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${playerId}`,
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: newAlias
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('id', playerId);
      expect(body).toHaveProperty('alias', newAlias);
      expect(body).toHaveProperty('userId', testUserId);
      expect(body).toHaveProperty('message', 'Player updated successfully');
    });

    it('should reject update without authentication', async () => {
      if (testPlayerIds.length === 0) return;

      const playerId = testPlayerIds[0];
      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${playerId}`,
        payload: {
          alias: 'newAlias'
        }
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject update of player not owned by user', async () => {
      const otherUserEmail = generateTestEmail('otheruser');
      const otherUserPassword = 'password12345';

      const otherRegisterResponse = await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: otherUserEmail,
          password: otherUserPassword
        }
      });

      const otherLoginResponse = await app.inject({
        method: 'POST',
        url: '/api/users/login',
        payload: {
          email: otherUserEmail,
          password: otherUserPassword
        }
      });

      const otherAuthToken = JSON.parse(otherLoginResponse.payload).token;

      if (testPlayerIds.length === 0) return;

      const playerId = testPlayerIds[0];
      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${playerId}`,
        headers: {
          authorization: `Bearer ${otherAuthToken}`
        },
        payload: {
          alias: 'hackedAlias'
        }
      });

      expect(response.statusCode).toBe(403);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });
  });

  describe('DELETE /api/players/:id', () => {
    it('should delete player owned by user', async () => {
              const uniqueAlias = `del${Date.now().toString().slice(-6)}`;
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/players',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: uniqueAlias
        }
      });

      const createBody = JSON.parse(createResponse.payload);
      const playerId = createBody.player.id;

      const deleteResponse = await app.inject({
        method: 'DELETE',
        url: `/api/players/${playerId}`,
        headers: {
          authorization: `Bearer ${authToken}`
        }
      });

      expect(deleteResponse.statusCode).toBe(200);

      const body = JSON.parse(deleteResponse.payload);
      expect(body).toHaveProperty('message', 'Player deleted successfully');
      expect(body).toHaveProperty('id', playerId);

      const getResponse = await app.inject({
        method: 'GET',
        url: `/api/players/${playerId}`
      });

      expect(getResponse.statusCode).toBe(404);
    });

    it('should reject delete without authentication', async () => {
      if (testPlayerIds.length === 0) return;

      const playerId = testPlayerIds[0];
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/players/${playerId}`
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject delete of player not owned by user', async () => {
      const otherUserEmail = generateTestEmail('deleteother');
      const otherUserPassword = 'password12345';

      const otherRegisterResponse = await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: otherUserEmail,
          password: otherUserPassword
        }
      });

      const otherLoginResponse = await app.inject({
        method: 'POST',
        url: '/api/users/login',
        payload: {
          email: otherUserEmail,
          password: otherUserPassword
        }
      });

      const otherAuthToken = JSON.parse(otherLoginResponse.payload).token;

      if (testPlayerIds.length === 0) return;

      const playerId = testPlayerIds[0];
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/players/${playerId}`,
        headers: {
          authorization: `Bearer ${otherAuthToken}`
        }
      });

      expect(response.statusCode).toBe(403);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });
  });
});
