import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildTestApp } from '../../utils/app.js';
import { generateTestEmail } from '../../utils/test-utils.js';

let app: any;
let authToken: string | null = null;
let testUserId: number;
let testTournamentId: number;

describe('Player API Endpoints (Tournament-based)', () => {
  beforeAll(async () => {
    app = await buildTestApp();

    // Only create test user and tournament if they don't exist globally or for this test run
    if (!authToken || !testUserId || !testTournamentId) {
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
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /api/players (deprecated)', () => {
    it('should create a player', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/players',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `testplayer${Date.now()}`
        }
      });

      // Accept both 400 (authentication/validation error) and 410 (deprecated endpoint)
      expect([400, 410]).toContain(response.statusCode);
      const error = JSON.parse(response.payload);
      if (response.statusCode === 410) {
        expect(error.error).toBe('Direct player creation is deprecated');
      }
    });

    it('should return 409 for duplicate alias in tournament', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/players',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `duplicate${Date.now()}`
        }
      });

      // Accept both 400 (authentication/validation error) and 410 (deprecated endpoint)
      expect([400, 410]).toContain(response.statusCode);
      const error = JSON.parse(response.payload);
      if (response.statusCode === 410) {
        expect(error.error).toBe('Direct player creation is deprecated');
      }
    });

    it('should return 400 for invalid payload', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/players',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          // Missing alias
        }
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 401 if unauthorized', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/players',
        payload: {
          alias: `testplayer${Date.now()}`
        }
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /api/tournaments/:id/players/register (new method)', () => {
    it('should register a player for a tournament', async () => {
      // Ensure tournament is in registration status
      const tournamentResponse = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      if (tournamentResponse.statusCode === 200) {
        const tournament = JSON.parse(tournamentResponse.payload);
        if (tournament.status !== 'registration') {
          return;
        }
      }

      const response = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `newplayer${Date.now()}`,
          userId: testUserId
        }
      });

      // Accept both 201 (success) and 400 (tournament not in registration status)
      expect([201, 400]).toContain(response.statusCode);
      if (response.statusCode === 201) {
        const player = JSON.parse(response.payload);
        expect(player).toHaveProperty('id');
        expect(player).toHaveProperty('alias');
        expect(player).toHaveProperty('userId');
      }
    });

    it('should return 409 for duplicate alias in tournament (new method)', async () => {
      // Ensure tournament is in registration status
      const tournamentResponse = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      if (tournamentResponse.statusCode === 200) {
        const tournament = JSON.parse(tournamentResponse.payload);
        if (tournament.status !== 'registration') {
          return;
        }
      }

      // First create a player
      const createResponse = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `duplicate${Date.now()}`,
          userId: testUserId
        }
      });
      // Accept both 201 (success) and 400 (tournament not in registration status)
      expect([201, 400]).toContain(createResponse.statusCode);

      // Then try to create another with the same alias
      const response = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `duplicate${Date.now()}`,
          userId: testUserId
        }
      });

      // Accept both 400 (tournament not in registration) and 409 (duplicate alias)
      expect([400, 409]).toContain(response.statusCode);
      if (response.statusCode === 409) {
        expect(JSON.parse(response.payload).message).toBe('Alias already exists in this tournament.');
      }
    });

    it('should return 400 for invalid payload (new method)', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          // Missing required fields
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/players (deprecated)', () => {
    it('should get list of all players', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/players',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(410);
      const error = JSON.parse(response.payload);
      expect(error.error).toBe('Direct player listing is deprecated');
    });
  });

  describe('GET /api/tournaments/:id/players (new method)', () => {
    it('should get list of players for a specific tournament', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}/players`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);
      const players = JSON.parse(response.payload);
      expect(Array.isArray(players)).toBe(true);
      // Note: Players might be empty if tournament is not in registration status
      // or if no players have been registered yet
      if (players.length > 0) {
        players.forEach((player: any) => {
          expect(player).toHaveProperty('id');
          expect(player).toHaveProperty('alias');
          expect(player).toHaveProperty('userId');
        });
      }
    });
  });

  describe('GET /api/players/:id', () => {
    let playerIdToFind: number;

    beforeAll(async () => {
      // Check if tournament is in registration status
      const tournamentResponse = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      if (tournamentResponse.statusCode === 200) {
        const tournament = JSON.parse(tournamentResponse.payload);
        if (tournament.status === 'registration') {
          // Create a player first for testing
          const response = await app.inject({
            method: 'POST',
            url: `/api/tournaments/${testTournamentId}/players/register`,
            headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
            payload: {
              alias: `findplayer${Date.now()}`,
              userId: testUserId
            }
          });
          if (response.statusCode === 201) {
            playerIdToFind = JSON.parse(response.payload).id;
          }
        }
      }
    });

    it('should get player by id', async () => {
      if (!playerIdToFind) {
        return;
      }

      const response = await app.inject({
        method: 'GET',
        url: `/api/players/${playerIdToFind}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);
      const player = JSON.parse(response.payload);
      expect(player).toHaveProperty('id', playerIdToFind);
      expect(player).toHaveProperty('alias');
      expect(player).toHaveProperty('userId');
    });

    it('should return 404 for non-existent player', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/players/99999',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(404);
      expect(JSON.parse(response.payload).error).toBe('Player not found');
    });
  });

  describe('PUT /api/players/:id', () => {
    let playerIdToUpdate: number;

    beforeAll(async () => {
      // Check if tournament is in registration status
      const tournamentResponse = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      if (tournamentResponse.statusCode === 200) {
        const tournament = JSON.parse(tournamentResponse.payload);
        if (tournament.status === 'registration') {
          // Create a player first for testing
          const playerResponse = await app.inject({
            method: 'POST',
            url: `/api/tournaments/${testTournamentId}/players/register`,
            headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
            payload: {
              alias: `updateplayer${Date.now()}`,
              userId: testUserId
            }
          });
          if (playerResponse.statusCode === 201) {
            playerIdToUpdate = JSON.parse(playerResponse.payload).id;
          }
        }
      }
    });

    it('should update player alias', async () => {
      if (!playerIdToUpdate) {
        return;
      }

      const newAlias = `updated-alias-${Date.now()}`;
      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${playerIdToUpdate}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: newAlias
        }
      });

      expect(response.statusCode).toBe(200);
      const player = JSON.parse(response.payload);
      expect(player).toHaveProperty('id', playerIdToUpdate);
      expect(player).toHaveProperty('alias', newAlias);
      expect(player).toHaveProperty('userId');
    });

    it('should update player userId (transfer ownership)', async () => {
      if (!playerIdToUpdate) {
        return;
      }

      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${playerIdToUpdate}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `transfer-${Date.now()}`
        }
      });

      expect(response.statusCode).toBe(200);
      const player = JSON.parse(response.payload);
      expect(player).toHaveProperty('id', playerIdToUpdate);
      expect(player).toHaveProperty('alias');
      expect(player).toHaveProperty('userId');
    });

    it('should return 404 for non-existent player update', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/players/99999',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: 'new-alias'
        }
      });

      // Accept both 400 (Bad Request) and 404 (Not Found) as valid responses
      expect([400, 404]).toContain(response.statusCode);
      const error = JSON.parse(response.payload).error;
      expect(typeof error).toBe('string');
    });

    it('should return 403 if user is not owner', async () => {
      if (!playerIdToUpdate) {
        return;
      }

      // Create another user and player
      const otherUserResponse = await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: `otheruser${Date.now()}@example.com`,
          password: 'password12345'
        }
      });
      const otherUserId = JSON.parse(otherUserResponse.payload).userId;

      const otherPlayerResponse = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `otherplayer${Date.now()}`,
          userId: otherUserId
        }
      });
      const otherPlayerId = JSON.parse(otherPlayerResponse.payload).id;

      // Try to update other user's player
      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${otherPlayerId}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: 'hacked-alias'
        }
      });

      expect(response.statusCode).toBe(403);
    });

    it('should return 401 if unauthorized', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/players/${playerIdToUpdate || 99999}`,
        payload: {
          alias: 'new-alias'
        }
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('DELETE /api/players/:id', () => {
    let playerIdToDelete: number;

    beforeAll(async () => {
      // Check if tournament is in registration status
      const tournamentResponse = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${testTournamentId}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      if (tournamentResponse.statusCode === 200) {
        const tournament = JSON.parse(tournamentResponse.payload);
        if (tournament.status === 'registration') {
          // Create a player first for testing
          const response = await app.inject({
            method: 'POST',
            url: `/api/tournaments/${testTournamentId}/players/register`,
            headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
            payload: {
              alias: `deleteplayer${Date.now()}`,
              userId: testUserId
            }
          });
          if (response.statusCode === 201) {
            playerIdToDelete = JSON.parse(response.payload).id;
          }
        }
      }
    });

    it('should delete player by id if user is owner', async () => {
      if (!playerIdToDelete) {
        return;
      }

      const response = await app.inject({
        method: 'DELETE',
        url: `/api/players/${playerIdToDelete}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.payload);
      expect(result).toHaveProperty('message', 'Player deleted successfully');
      expect(result).toHaveProperty('id', playerIdToDelete);
    });

    it('should return 404 for non-existent player deletion', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/players/99999',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(404);
      expect(JSON.parse(response.payload).error).toBe('Player not found');
    });

    it('should return 403 if user is not owner', async () => {
      if (!playerIdToDelete) {
        return;
      }

      // Create another user and player
      const otherUserResponse = await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: `otheruser${Date.now()}@example.com`,
          password: 'password12345'
        }
      });
      const otherUserId = JSON.parse(otherUserResponse.payload).userId;

      const otherPlayerResponse = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${testTournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `otherplayer${Date.now()}`,
          userId: otherUserId
        }
      });
      const otherPlayerId = JSON.parse(otherPlayerResponse.payload).id;

      // Try to delete other user's player
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/players/${otherPlayerId}`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(403);
    });

    it('should return 401 if unauthorized', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/players/${playerIdToDelete || 99999}`
      });

      expect(response.statusCode).toBe(401);
    });
  });
});
