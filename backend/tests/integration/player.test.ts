import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../utils/app.js';

describe('Player API Endpoints (Tournament-based)', () => {
  let app: FastifyInstance;
  let authToken: string | null = null;
  let testUserId: number;
  let testTournamentId: number;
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

    const tournamentResponse = await app.inject({
      method: 'POST',
      url: '/api/tournaments',
      headers: {
        authorization: `Bearer ${authToken}`
      },
      payload: {
        name: `Test Tournament ${Date.now()}`
      }
    });

    expect(tournamentResponse.statusCode).toBe(201);
    const tournament = JSON.parse(tournamentResponse.payload);
    testTournamentId = tournament.id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/players (deprecated)', () => {
    it('should reject direct player creation with deprecation message', async () => {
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

      expect(response.statusCode).toBe(410);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error', 'Direct player creation is deprecated');
      expect(body).toHaveProperty('message');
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

    it('should reject player creation with duplicate alias (deprecated)', async () => {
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

      expect(firstResponse.statusCode).toBe(410);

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

      expect(secondResponse.statusCode).toBe(410);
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

  describe('POST /api/tournaments/:id/players/register (new method)', () => {
    it('should create a new player profile for tournament', async () => {
      const uniqueAlias = `p${Date.now().toString().slice(-8)}${generateSafeRandomString(3)}`;

      const response = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: uniqueAlias,
          userId: testUserId
        }
      });

      expect(response.statusCode).toBe(201);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('alias', uniqueAlias);
      expect(body).toHaveProperty('userId', testUserId);

      testPlayerIds.push(body.id);
    });

    it('should reject player registration with duplicate alias in same tournament', async () => {
      const duplicateAlias = `dup${Date.now().toString().slice(-8)}`;

      const firstResponse = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: duplicateAlias,
          userId: testUserId
        }
      });

      expect(firstResponse.statusCode).toBe(201);
      const firstPlayer = JSON.parse(firstResponse.payload);
      testPlayerIds.push(firstPlayer.id);

      const secondResponse = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: duplicateAlias,
          userId: testUserId
        }
      });

      expect(secondResponse.statusCode).toBe(400);

      const body = JSON.parse(secondResponse.payload);
      expect(body).toHaveProperty('error');
    });

    it('should reject player registration with invalid alias', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: '',
          userId: testUserId
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/players (deprecated)', () => {
    it('should reject direct player listing with deprecation message', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/players'
      });

      expect(response.statusCode).toBe(410);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error', 'Direct player listing is deprecated');
      expect(body).toHaveProperty('message');
    });
  });

  describe('GET /api/tournaments/:id/players (new method)', () => {
    it('should get list of players for tournament', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}/players`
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
    it('should get specific player by ID', async () => {
      if (testPlayerIds.length === 0) {
        const uniqueAlias = `g${Date.now().toString().slice(-8)}`;
        const createResponse = await app.inject({
          method: 'POST',
          url: `/api/tournaments/${testTournamentId}/players/register`,
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            alias: uniqueAlias,
            userId: testUserId
          }
        });
        const createBody = JSON.parse(createResponse.payload);
        testPlayerIds.push(createBody.id);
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
      expect(body).toHaveProperty('userId');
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
          url: `/api/tournaments/${testTournamentId}/players/register`,
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: {
            alias: uniqueAlias,
            userId: testUserId
          }
        });
        const createBody = JSON.parse(createResponse.payload);
        testPlayerIds.push(createBody.id);
      }

      const playerId = testPlayerIds[0];
      const newAlias = `updated${Date.now().toString().slice(-8)}`;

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
      expect(body).toHaveProperty('alias', newAlias);
      expect(body).toHaveProperty('message', 'Player updated successfully');
    });

    it('should reject update without authentication', async () => {
      if (testPlayerIds.length === 0) return;

      const playerId = testPlayerIds[0];

      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${playerId}`,
        payload: {
          alias: 'newalias'
        }
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject update of player not owned by user', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/players/99999',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: 'newalias'
        }
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('DELETE /api/players/:id', () => {
    it('should delete player owned by user', async () => {
      const uniqueAlias = `d${Date.now().toString().slice(-8)}`;

      const createResponse = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          alias: uniqueAlias,
          userId: testUserId
        }
      });

      const createBody = JSON.parse(createResponse.payload);
      const playerId = createBody.id;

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
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/players/99999',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      });

      expect(response.statusCode).toBe(404);
    });
  });
});
