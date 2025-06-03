import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../utils/app.js';

describe('Player API Endpoints', () => {
  let app: FastifyInstance;
  let authToken: string | null = null;
  let createdPlayerIds: number[] = [];
  let testPlayerId: number;
  let testAlias: string;
  let testPassword: string;
  const timestamp = Date.now();

  const generateSafeRandomString = (length: number = 8): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const shortTimestamp = () => String(Date.now()).slice(-6);

  beforeAll(async () => {
    app = await buildTestApp();
    console.log('Setting up player tests...');

    const seedPlayerAlias = `seed${shortTimestamp()}`;
    testAlias = seedPlayerAlias;
    testPassword = 'password12345';

    const seedRegisterResponse = await app.inject({
      method: 'POST',
      url: '/api/players/register',
      payload: {
        alias: seedPlayerAlias,
        password: 'password12345'
      }
    });

    if (seedRegisterResponse.statusCode === 201) {
      const loginResponse = await app.inject({
        method: 'POST',
        url: '/api/players/login',
        payload: {
          alias: seedPlayerAlias,
          password: 'password12345'
        }
      });

      if (loginResponse.statusCode === 200) {
        const loginBody = JSON.parse(loginResponse.payload);
        authToken = loginBody.token;
        console.log('Authentication token acquired for tests');
      } else {
        console.warn('Failed to login with seed player');
      }
    } else {
      console.warn('Failed to create seed player for authentication');
    }
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/players/register', () => {
    it('should register a new player', async () => {
      const uniqueAlias = `p${shortTimestamp()}${generateSafeRandomString(4)}`;

      const response = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: uniqueAlias,
          password: 'password12345'
        }
      });

      expect(response.statusCode).toBe(201);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('alias', uniqueAlias);
      expect(body).not.toHaveProperty('passwordHash');

      createdPlayerIds.push(body.id);
    });

    it('should reject registration with duplicate alias', async () => {
      const duplicateAlias = `dup${shortTimestamp()}${generateSafeRandomString(3)}`;

      const firstResponse = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: duplicateAlias,
          password: 'password12345'
        }
      });

      expect(firstResponse.statusCode).toBe(201);
      const firstPlayer = JSON.parse(firstResponse.payload);
      createdPlayerIds.push(firstPlayer.id);

      const secondResponse = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: duplicateAlias,
          password: 'password12345'
        }
      });

      expect(secondResponse.statusCode).toBe(409);

      const body = JSON.parse(secondResponse.payload);
      expect(body).toHaveProperty('error');
    });

    it('should reject registration with invalid alias', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: '',
          password: 'password12345'
        }
      });

      expect(response.statusCode).toBe(400);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });

    it('should reject registration with short password', async () => {
      const uniqueAlias = `short${shortTimestamp()}`;

      const response = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: uniqueAlias,
          password: '123'
        }
      });

      expect(response.statusCode).toBe(400);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });
  });

  describe('GET /api/players', () => {
    it('should get list of all players', async () => {
      if (!authToken) {
        console.log('No auth token available - creating one for this test');
        const uniqueAlias = `auth${shortTimestamp()}`;

        const registerResponse = await app.inject({
          method: 'POST',
          url: '/api/players/register',
          payload: {
            alias: uniqueAlias,
            password: 'password12345'
          }
        });

        if (registerResponse.statusCode === 201) {
          const loginResponse = await app.inject({
            method: 'POST',
            url: '/api/players/login',
            payload: {
              alias: uniqueAlias,
              password: 'password12345'
            }
          });

          if (loginResponse.statusCode === 200) {
            authToken = JSON.parse(loginResponse.payload).token;
          }
        }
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
    });
  });

  describe('GET /api/players/:id', () => {
    it('should get player by id', async () => {
      const uniqueAlias = `get${shortTimestamp()}`;

      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: uniqueAlias,
          password: 'password12345'
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const player = JSON.parse(createResponse.payload);
      createdPlayerIds.push(player.id);

      const response = await app.inject({
        method: 'GET',
        url: `/api/players/${player.id}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('id', player.id);
      expect(body).toHaveProperty('alias', uniqueAlias);
      expect(body).not.toHaveProperty('passwordHash');
    });

    it('should return 404 for non-existent player', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/players/99999',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(404);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });
  });

  describe('POST /api/players/login', () => {
    it('should authenticate valid credentials', async () => {
      const uniqueAlias = `login${shortTimestamp()}`;
      const password = 'password12345';

      const registerResponse = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: uniqueAlias,
          password
        }
      });

      expect(registerResponse.statusCode).toBe(201);
      const player = JSON.parse(registerResponse.payload);
      createdPlayerIds.push(player.id);

      const loginResponse = await app.inject({
        method: 'POST',
        url: '/api/players/login',
        payload: {
          alias: uniqueAlias,
          password
        }
      });

      expect(loginResponse.statusCode).toBe(200);

      const body = JSON.parse(loginResponse.payload);
      expect(body).toHaveProperty('token');
    });

    it('should reject invalid credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/players/login',
        payload: {
          alias: 'nonexistent_player',
          password: 'wrongpassword'
        }
      });

      expect(response.statusCode).toBe(401);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });
  });

  describe('PUT /api/players/:id', () => {
    it('should update player information', async () => {
      const uniqueAlias = `upd${shortTimestamp()}`;
      const password = 'password12345';

      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: uniqueAlias,
          password
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const player = JSON.parse(createResponse.payload);
      const playerId = player.id;

      const loginResponse = await app.inject({
        method: 'POST',
        url: '/api/players/login',
        payload: {
          alias: uniqueAlias,
          password
        }
      });

      expect(loginResponse.statusCode).toBe(200);
      const loginData = JSON.parse(loginResponse.payload);
      const playerToken = loginData.token;

      const updatedAlias = `new${uniqueAlias}`;
      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${playerId}`,
        headers: {
          Authorization: `Bearer ${playerToken}`
        },
        payload: {
          alias: updatedAlias,
          password: 'newpassword12345'
        }
      });

      expect(response.statusCode).toBe(200);

      const getResponse = await app.inject({
        method: 'GET',
        url: `/api/players/${playerId}`,
        headers: {
          Authorization: `Bearer ${playerToken}`
        }
      });

      expect(getResponse.statusCode).toBe(200);
      const updatedPlayer = JSON.parse(getResponse.payload);
      expect(updatedPlayer).toHaveProperty('alias', updatedAlias);
    });

    it('should return 403 when updating a different player', async () => {
      if (!authToken) {
        console.log('No auth token available - creating one for this test');
        const uniqueAlias = `auth${shortTimestamp()}`;

        const registerResponse = await app.inject({
          method: 'POST',
          url: '/api/players/register',
          payload: {
            alias: uniqueAlias,
            password: 'password12345'
          }
        });

        if (registerResponse.statusCode === 201) {
          const loginResponse = await app.inject({
            method: 'POST',
            url: '/api/players/login',
            payload: {
              alias: uniqueAlias,
              password: 'password12345'
            }
          });

          if (loginResponse.statusCode === 200) {
            authToken = JSON.parse(loginResponse.payload).token;
          }
        }
      }

      const anotherAlias = `other${shortTimestamp()}`;

      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: anotherAlias,
          password: 'password12345'
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const anotherPlayer = JSON.parse(createResponse.payload);
      const anotherPlayerId = anotherPlayer.id;

      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${anotherPlayerId}`,
        headers: {
          Authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: `mod${anotherAlias}`,
          password: 'newpassword'
        }
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('DELETE /api/players/:id', () => {
    it('should delete a player', async () => {
      const uniqueAlias = `del${shortTimestamp()}`;
      const password = 'password12345';

      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: uniqueAlias,
          password
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const player = JSON.parse(createResponse.payload);
      const playerId = player.id;

      const loginResponse = await app.inject({
        method: 'POST',
        url: '/api/players/login',
        payload: {
          alias: uniqueAlias,
          password
        }
      });

      expect(loginResponse.statusCode).toBe(200);
      const loginData = JSON.parse(loginResponse.payload);
      const playerToken = loginData.token;

      const response = await app.inject({
        method: 'DELETE',
        url: `/api/players/${playerId}`,
        headers: {
          Authorization: `Bearer ${playerToken}`
        }
      });

      expect(response.statusCode).toBe(200);

      const getResponse = await app.inject({
        method: 'GET',
        url: `/api/players/${playerId}`,
        headers: {
          Authorization: `Bearer ${playerToken}`
        }
      });

      expect(getResponse.statusCode).toBe(404);
    });

    it('should return 403 when deleting a different player', async () => {
      const uniqueAlias = `prot${shortTimestamp()}`;

      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/players/register',
        payload: {
          alias: uniqueAlias,
          password: 'password12345'
        }
      });

      if (createResponse.statusCode !== 201) {
        console.error('Failed to create protected player:', createResponse.statusCode);
        console.error(createResponse.payload);
      }

      expect(createResponse.statusCode).toBe(201);
      const player = JSON.parse(createResponse.payload);
      const protectedPlayerId = player.id;

      if (!authToken) {
        console.log('No auth token available - this test will likely fail');
      }

      const response = await app.inject({
        method: 'DELETE',
        url: `/api/players/${protectedPlayerId}`,
        headers: authToken ? {
          Authorization: `Bearer ${authToken}`
        } : {}
      });

      expect(response.statusCode).toBe(403);
    });
  });
});
