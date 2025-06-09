import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../utils/app.js';

describe('Game API Endpoints', () => {
  let app: FastifyInstance;
  let testGameId: string;
  let playerIds: number[] = [];
  let authToken: string;
  let testTournamentId: number;
  let testUserId: number;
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

    const testEmail = `gameuser${Date.now()}@example.com`;
    const testPassword = 'password12345';

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/api/users/register',
      payload: {
        email: testEmail,
        password: testPassword
      }
    });

    if (registerResponse.statusCode !== 201) {
      return;
    }

    const registerData = JSON.parse(registerResponse.payload);
    testUserId = registerData.userId;

    const loginResponse = await app.inject({
      method: 'POST',
      url: '/api/users/login',
      payload: {
        email: testEmail,
        password: testPassword
      }
    });

    if (loginResponse.statusCode !== 200) {
      return;
    }

    const loginData = JSON.parse(loginResponse.payload);
    authToken = loginData.token;

    const testTournamentResponse = await app.inject({
      method: 'POST',
      url: '/api/tournaments',
      headers: {
        authorization: `Bearer ${authToken}`
      },
      payload: {
        name: `Game Test Tournament ${Date.now()}`
      }
    });

    if (testTournamentResponse.statusCode !== 201) {
      playerIds = [1, 2, 3, 4];
      return;
    }

    const testTournament = JSON.parse(testTournamentResponse.payload);
    testTournamentId = testTournament.id;

    for (let i = 1; i <= 4; i++) {
      try {
        const uniqueAlias = `g${i}${shortTimestamp()}`;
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

        if (response.statusCode === 201) {
          const player = JSON.parse(response.payload);
          playerIds.push(player.id);
        }
      } catch (error) {
        console.error(`Error creating test player ${i}:`, error);
      }
    }

    if (playerIds.length < 2) {
      playerIds = [1, 2, 3, 4];
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(async () => {
    for (let i = 0; i < 2; i++) {
      if (i >= playerIds.length) {
        const uniqueAlias = `gp${i}${shortTimestamp()}`;

        if (testTournamentId) {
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

          if (createResponse.statusCode === 201) {
            const player = JSON.parse(createResponse.payload);
            playerIds.push(player.id);
          }
        }
      }
    }

    const response = await app.inject({
      method: 'POST',
      url: '/api/games',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        playerIds: [playerIds[0], playerIds[1]]
      }
    });

    expect(response.statusCode).toBe(201);
    const game = JSON.parse(response.payload);
    testGameId = game.id;
  });

  describe('POST /api/games', () => {
    it('should create a new game with given players', async () => {
      let gamePlayerIds: number[];

      if (playerIds.length >= 4) {
        gamePlayerIds = playerIds.slice(2, 4);
      } else {
        gamePlayerIds = [];
        if (testTournamentId) {
          for (let i = 0; i < 2; i++) {
            const uniqueAlias = `ng${i}${shortTimestamp()}`;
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

            if (createResponse.statusCode === 201) {
              const player = JSON.parse(createResponse.payload);
              gamePlayerIds.push(player.id);
            }
          }
        }

        if (gamePlayerIds.length < 2) {
          gamePlayerIds = playerIds.slice(0, 2);
        }
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/games',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          playerIds: gamePlayerIds
        }
      });

      expect(response.statusCode).toBe(201);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('status', 'waiting');
      expect(body).toHaveProperty('players');
      expect(body.players.length).toBe(2);
    });

    it('should reject request with less than 2 players', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/games',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          playerIds: [playerIds[0]]
        }
      });

      expect(response.statusCode).toBe(400);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });
  });

  describe('GET /api/games/:id', () => {
    it('should get game by id', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/games/${testGameId}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', testGameId);
      expect(body).toHaveProperty('status');
      expect(body).toHaveProperty('players');
    });

    it('should return 404 for non-existent game', async () => {
      const nonExistentId = `none${shortTimestamp()}`;
      const response = await app.inject({
        method: 'GET',
        url: `/api/games/${nonExistentId}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('POST /api/games/:id/start', () => {
    it('should start a game', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/games/${testGameId}/start`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', testGameId);
      expect(body).toHaveProperty('status', 'playing');
    });
  });

  describe('PUT /api/games/:id/state', () => {
    it('should update game state', async () => {
      await app.inject({
        method: 'POST',
        url: `/api/games/${testGameId}/start`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      const response = await app.inject({
        method: 'PUT',
        url: `/api/games/${testGameId}/state`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          state: {
            players: [
              { id: playerIds[0], score: 1 },
              { id: playerIds[1], score: 0 }
            ]
          }
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', testGameId);
      expect(body).toHaveProperty('state');
      if (body.state && body.state.players) {
        const player = body.state.players.find((p: any) => p.id === playerIds[0]);
        expect(player).toBeDefined();
        expect(player.score).toBe(1);
      }
    });
  });

  describe('POST /api/games/:id/finish', () => {
    it('should end a game and set winner', async () => {
      await app.inject({
        method: 'POST',
        url: `/api/games/${testGameId}/start`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      const response = await app.inject({
        method: 'POST',
        url: `/api/games/${testGameId}/finish`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          winnerId: playerIds[0]
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', testGameId);
      expect(body).toHaveProperty('status', 'finished');
      expect(body).toHaveProperty('winner', playerIds[0]);
    });

    it('should reject request without winner ID', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/games/${testGameId}/finish`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {}
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/games', () => {
    it('should get list of all games', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/games',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(0);
      expect(body.some(game => game.id === testGameId)).toBe(true);
    });
  });

  describe('GET /api/games/players/:playerId', () => {
    it('should get games for a specific player', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/games/players/${playerIds[0]}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(Array.isArray(body)).toBe(true);
      expect(body.some(game => game.id === testGameId)).toBe(true);
    });
  });
});
