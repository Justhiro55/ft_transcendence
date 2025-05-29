import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../utils/app.js';

describe('Tournament API Endpoints', () => {
  let app: FastifyInstance;
  let testTournamentId: number;
  let playerIds: number[];

  beforeAll(async () => {
    app = await buildTestApp();
    playerIds = [1, 2, 3, 4];
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/tournaments',
      payload: {
        name: `Test Tournament ${Date.now()}`
      }
    });

    expect(response.statusCode).toBe(201);
    const tournament = JSON.parse(response.payload);
    testTournamentId = tournament.id;

    for (const playerId of playerIds) {
      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players`,
        payload: {
          playerId
        }
      });
    }

    const loginResponse = await app.inject({
      method: 'POST',
      url: '/api/players/login',
      payload: {
        alias: 'testuser',
        password: 'password'
      }
    });

    const token = JSON.parse(loginResponse.payload).token;

    const playersResponse = await app.inject({
      method: 'GET',
      url: '/api/players',
      headers: {
        authorization: `Bearer ${token}`
      }
    });
  });

  describe('POST /api/tournaments', () => {
    it('should create a new tournament', async () => {
      const tournamentName = `Tournament ${Date.now()}`;
      const response = await app.inject({
        method: 'POST',
        url: '/api/tournaments',
        payload: {
          name: tournamentName
        }
      });

      expect(response.statusCode).toBe(201);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('name', tournamentName);
      expect(body).toHaveProperty('status', 'registration');
    });

    it('should reject request without name', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/tournaments',
        payload: {}
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/tournaments/:id', () => {
    it('should get tournament by id', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}`
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('id', testTournamentId);
      expect(body).toHaveProperty('status');
      expect(body).toHaveProperty('name');
    });

    it('should return 404 for non-existent tournament', async () => {
      const nonExistentId = 9999;
      const response = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${nonExistentId}`
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('POST /api/tournaments/:id/players', () => {
    it('should add a player to tournament', async () => {
      const newPlayerId = 5;
      const response = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players`,
        payload: {
          playerId: newPlayerId
        }
      });

      expect(response.statusCode).toBe(200);

      const tournamentResponse = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}`
      });

      const tournament = JSON.parse(tournamentResponse.payload);
      expect(tournament.players).toContain(newPlayerId);
    });
  });

  describe('DELETE /api/tournaments/:id/players', () => {
    it('should remove a player from tournament', async () => {
      const playerToRemove = playerIds[0];
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/tournaments/${testTournamentId}/players`,
        payload: {
          playerId: playerToRemove
        }
      });

      expect(response.statusCode).toBe(200);

      const tournamentResponse = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}`
      });

      const tournament = JSON.parse(tournamentResponse.payload);
      expect(tournament.players.map((p: { id: number }) => p.id)).not.toContain(playerToRemove);
    });
  });

  describe('POST /api/tournaments/:id/start', () => {
    it('should start a tournament', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/start`
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('message');
      expect(body).toHaveProperty('tournamentId');
      expect(body).toHaveProperty('status', 'ongoing');
    });
  });

  describe('GET /api/tournaments/:id/matches/next', () => {
    it('should get next match in tournament', async () => {
      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/start`
      });

      const response = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}/matches/next`
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('match');
      expect(body).toHaveProperty('players');
      expect(body.match).toHaveProperty('id');
      expect(body.match).toHaveProperty('playerIds');
      expect(Array.isArray(body.players)).toBe(true);
    });
  });

  describe('GET /api/tournaments/:id/current-round', () => {
    it('should get all matches for current round', async () => {
      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/start`
      });

      const response = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}/current-round`
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('matches');
      expect(Array.isArray(body.matches)).toBe(true);
      expect(body.matches.length).toBeGreaterThan(0);
      expect(body.matches[0]).toHaveProperty('round');
    });
  });

  describe('GET /api/tournaments', () => {
    it('should get list of all tournaments', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/tournaments'
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(0);
      expect(body.some((t: { id: number }) => t.id === testTournamentId)).toBe(true);
    });
  });

  describe('GET /api/tournaments/status/:status', () => {
    it('should get tournaments by status', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/tournaments/status/registration'
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(Array.isArray(body)).toBe(true);
      expect(body.every((t: { status: string }) => t.status === 'registration')).toBe(true);
      expect(body.some((t: { id: number }) => t.id === testTournamentId)).toBe(true);
    });
  });

  describe('GET /api/tournaments/players/:playerId', () => {
    it('should get tournaments for a specific player', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/tournaments/players/${playerIds[0]}`
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(Array.isArray(body)).toBe(true);
      expect(body.some((t: { id: number }) => t.id === testTournamentId)).toBe(true);
    });
  });

  describe('POST /api/tournaments/:id/matches/:matchId/result', () => {
    it('should record the result of a match', async () => {
      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/start`
      });

      const matchResponse = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}/matches/next`
      });

      const matchData = JSON.parse(matchResponse.payload);
      const matchId = matchData.match.id;
      const winnerId = matchData.match.playerIds[0];

      const response = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/matches/${matchId}/result`,
        payload: {
          winnerId
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);

      expect(body).toHaveProperty('message');
      expect(body).toHaveProperty('tournamentId');
      expect(body).toHaveProperty('matchId', matchId);
    });
  });
});
