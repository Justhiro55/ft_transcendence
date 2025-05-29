import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../utils/app.js';
import { v4 as uuidv4 } from 'uuid';

describe('Game API Endpoints', () => {
  let app: FastifyInstance;
  let testGameId: string;
  let playerIds: number[];

  beforeAll(async () => {
    app = await buildTestApp();
    playerIds = [1, 2];
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/games',
      payload: {
        playerIds
      }
    });

    expect(response.statusCode).toBe(201);
    const game = JSON.parse(response.payload);
    testGameId = game.id;
  });

  describe('POST /api/games', () => {
    it('should create a new game with given players', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/games',
        payload: {
          playerIds: [3, 4]
        }
      });

      expect(response.statusCode).toBe(201);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('status', 'waiting');
      expect(body).toHaveProperty('players');
      expect(body.players).toEqual([3, 4]);
    });

    it('should reject request with less than 2 players', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/games',
        payload: {
          playerIds: [1]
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
        url: `/api/games/${testGameId}`
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', testGameId);
      expect(body).toHaveProperty('status');
      expect(body).toHaveProperty('players');
    });

    it('should return 404 for non-existent game', async () => {
      const nonExistentId = uuidv4();
      const response = await app.inject({
        method: 'GET',
        url: `/api/games/${nonExistentId}`
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('POST /api/games/:id/start', () => {
    it('should start a game', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/games/${testGameId}/start`
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', testGameId);
      expect(body).toHaveProperty('status', 'playing');
    });
  });

  describe('PUT /api/games/:id/score', () => {
    it('should update player score', async () => {
      await app.inject({
        method: 'POST',
        url: `/api/games/${testGameId}/start`
      });

      const response = await app.inject({
        method: 'PUT',
        url: `/api/games/${testGameId}/score`,
        payload: {
          playerId: playerIds[0],
          increment: 1
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', testGameId);
      expect(body.state.players).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: playerIds[0],
            score: 1
          })
        ])
      );
    });
  });

  describe('POST /api/games/:id/finish', () => {
    it('should end a game and set winner', async () => {
      await app.inject({
        method: 'POST',
        url: `/api/games/${testGameId}/start`
      });

      const response = await app.inject({
        method: 'POST',
        url: `/api/games/${testGameId}/finish`,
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
        payload: {}
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/games', () => {
    it('should get list of all games', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/games'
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
        url: `/api/games/players/${playerIds[0]}`
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(Array.isArray(body)).toBe(true);
      expect(body.some(game => game.id === testGameId)).toBe(true);
    });
  });
});
