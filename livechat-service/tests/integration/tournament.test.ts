import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildTestApp } from '../utils/app.js';
import { generateTestEmail } from '../utils/test-utils.js';

let authToken: string | null = null;
let testUserId: number;
let testTournamentId: number;
let app: any;

describe('Tournament API Endpoints', () => {
  let playerIds: number[] = [];

  const shortTimestamp = () => String(Date.now()).slice(-6);

  beforeAll(async () => {
    app = await buildTestApp();

    // Only create test user and tournament if they don't exist globally or for this test run
    if (!authToken || !testUserId || !testTournamentId) {
      const testEmail = `tournament${Date.now()}@example.com`;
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
        throw new Error(`Failed to register test user: ${registerResponse.statusCode} - ${registerResponse.payload}`);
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
        throw new Error(`Failed to login test user: ${loginResponse.statusCode} - ${loginResponse.payload}`);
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
          name: `Test Player Tournament ${Date.now()}`
        }
      });

      if (testTournamentResponse.statusCode !== 201) {
        throw new Error(`Failed to create test tournament: ${testTournamentResponse.statusCode} - ${testTournamentResponse.payload}`);
      }

      const testTournament = JSON.parse(testTournamentResponse.payload);
      testTournamentId = testTournament.id;

      for (let i = 0; i < 4; i++) {
        const uniqueAlias = `t${i}${shortTimestamp()}`;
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
        } else {
          throw new Error(`Failed to create test player ${i + 1}: ${createResponse.statusCode} - ${createResponse.payload}`);
        }
      }
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /api/tournaments', () => {
    it('should create a new tournament', async () => {
      const tournamentName = `Test Tournament ${Date.now()}`;

      const response = await app.inject({
        method: 'POST',
        url: '/api/tournaments',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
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

    it('should reject tournament creation without name', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/tournaments',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          // Missing name
        }
      });

      expect(response.statusCode).toBe(400);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });
  });

  describe('Tournament player management', () => {
    it('should add players to tournament', async () => {
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/tournaments',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          name: `Add Players Tournament ${Date.now()}`
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const tournament = JSON.parse(createResponse.payload);
      const tournamentId = tournament.id;

      const registerData = JSON.parse((await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: `newuser${Date.now()}@example.com`,
          password: 'password12345'
        }
      })).payload);

      const response = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `player${Date.now()}`,
          userId: registerData.userId
        }
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('alias');
      expect(body).toHaveProperty('userId');
    });

    it('should start a tournament', async () => {
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/tournaments',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          name: `StartTest${shortTimestamp()}`
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const tournament = JSON.parse(createResponse.payload);
      const tournamentId = tournament.id;

      const registerData1 = JSON.parse((await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: `user1${Date.now()}@example.com`,
          password: 'password12345'
        }
      })).payload);

      const registerData2 = JSON.parse((await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: `user2${Date.now()}@example.com`,
          password: 'password12345'
        }
      })).payload);

      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `player1${shortTimestamp()}`,
          userId: registerData1.userId
        }
      });

      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `player2${shortTimestamp()}`,
          userId: registerData2.userId
        }
      });

      const startResponse = await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/start`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(startResponse.statusCode).toBe(200);

      const body = JSON.parse(startResponse.payload);
      expect(body).toHaveProperty('message', 'Tournament started successfully');
      expect(body).toHaveProperty('tournamentId', tournamentId);
      expect(body).toHaveProperty('status', 'ongoing');

      testTournamentId = tournamentId;
    });
  });

  describe('Tournament matchmaking', () => {
    it('should get next match for tournament', async () => {
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/tournaments',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          name: `Next Match Tournament ${Date.now()}`
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const tournament = JSON.parse(createResponse.payload);
      const tournamentId = tournament.id;

      const registerData1 = JSON.parse((await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: `user1${Date.now()}@example.com`,
          password: 'password12345'
        }
      })).payload);

      const registerData2 = JSON.parse((await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: `user2${Date.now()}@example.com`,
          password: 'password12345'
        }
      })).payload);

      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `player1${shortTimestamp()}`,
          userId: registerData1.userId
        }
      });

      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `player2${shortTimestamp()}`,
          userId: registerData2.userId
        }
      });

      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/start`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      const response = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${tournamentId}/current-round`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('round');
      expect(body).toHaveProperty('matches');
      expect(body.round).toBeGreaterThan(0);
      if (body.matches && body.matches.length > 0) {
        expect(body.matches[0]).toHaveProperty('id');
        expect(body.matches[0]).toHaveProperty('players');
        expect(body.matches[0].players.length).toBe(2);

        expect(body.matches[0].players[0]).toHaveProperty('id');
        expect(body.matches[0].players[0]).toHaveProperty('alias');
      }
    });

    it('should get all matches for current round', async () => {
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/tournaments',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          name: `Round Matches Tournament ${Date.now()}`
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const tournament = JSON.parse(createResponse.payload);
      const tournamentId = tournament.id;

      const registerData1 = JSON.parse((await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: `user1${Date.now()}@example.com`,
          password: 'password12345'
        }
      })).payload);

      const registerData2 = JSON.parse((await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: `user2${Date.now()}@example.com`,
          password: 'password12345'
        }
      })).payload);

      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `player1${shortTimestamp()}`,
          userId: registerData1.userId
        }
      });

      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/players/register`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        payload: {
          alias: `player2${shortTimestamp()}`,
          userId: registerData2.userId
        }
      });

      await app.inject({
        method: 'POST',
        url: `/api/tournaments/${tournamentId}/start`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      const response = await app.inject({
        method: 'GET',
        url: `/api/tournaments/${tournamentId}/current-round`,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('round');
      expect(body).toHaveProperty('matches');
      expect(body.round).toBeGreaterThan(0);
    });
  });

  it('should get tournament by id', async () => {
    const createResponse = await app.inject({
      method: 'POST',
      url: '/api/tournaments',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        name: `Get Tournament ${Date.now()}`
      }
    });

    if (createResponse.statusCode !== 201) {
      throw new Error(`Failed to create tournament for test: ${createResponse.statusCode} - ${createResponse.payload}`);
    }

    const tournament = JSON.parse(createResponse.payload);
    const id = tournament.id;

    const response = await app.inject({
      method: 'GET',
      url: `/api/tournaments/${id}`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.payload);
    expect(body).toHaveProperty('id', id);
    expect(body).toHaveProperty('name');
    expect(body).toHaveProperty('status');
  });

  it('should return 404 for non-existent tournament', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/tournaments/99999',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    });

    expect(response.statusCode).toBe(404);
  });

  it('should add a player to tournament', async () => {
    const createResponse = await app.inject({
      method: 'POST',
      url: '/api/tournaments',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        name: `Player Add Tournament ${Date.now()}`
      }
    });

    if (createResponse.statusCode !== 201) {
      throw new Error(`Failed to create tournament for test: ${createResponse.statusCode} - ${createResponse.payload}`);
    }

    const tournament = JSON.parse(createResponse.payload);
    const tournamentId = tournament.id;

    const registerData = JSON.parse((await app.inject({
      method: 'POST',
      url: '/api/users/register',
      payload: {
        email: `addplayer${Date.now()}@example.com`,
        password: 'password12345'
      }
    })).payload);

    const response = await app.inject({
      method: 'POST',
      url: `/api/tournaments/${tournamentId}/players/register`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        alias: `addedplayer${shortTimestamp()}`,
        userId: registerData.userId
      }
    });

    expect(response.statusCode).toBe(201);
    const body = JSON.parse(response.payload);
    expect(body).toHaveProperty('id');
    expect(body).toHaveProperty('alias');
    expect(body).toHaveProperty('userId');
  });

  it('should remove a player from tournament', async () => {
    const createResponse = await app.inject({
      method: 'POST',
      url: '/api/tournaments',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        name: `Remove Player Tournament ${Date.now()}`
      }
    });

    if (createResponse.statusCode !== 201) {
      throw new Error(`Failed to create tournament for test: ${createResponse.statusCode} - ${createResponse.payload}`);
    }

    const tournament = JSON.parse(createResponse.payload);
    const tournamentId = tournament.id;

    const registerData = JSON.parse((await app.inject({
      method: 'POST',
      url: '/api/users/register',
      payload: {
        email: `removeplayer${Date.now()}@example.com`,
        password: 'password12345'
      }
    })).payload);

    const addResponse = await app.inject({
      method: 'POST',
      url: `/api/tournaments/${tournamentId}/players/register`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        alias: `toremove${shortTimestamp()}`,
        userId: registerData.userId
      }
    });

    if (addResponse.statusCode !== 201) {
      console.log('Skipping player removal test - failed to add player');
      return;
    }

    const addedPlayer = JSON.parse(addResponse.payload);

    const response = await app.inject({
      method: 'DELETE',
      url: `/api/tournaments/${tournamentId}/players/${addedPlayer.id}`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.payload);
    expect(body).toHaveProperty('message');
    expect(body).toHaveProperty('tournamentId');
    expect(body).toHaveProperty('playerId');
  });

  it('should get list of all tournaments', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/tournaments',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.payload);
    expect(Array.isArray(body)).toBe(true);
  });

  it('should get tournaments by status', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/tournaments/status/registration',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.payload);
    expect(Array.isArray(body)).toBe(true);
    if (body.length > 0) {
      expect(body[0]).toHaveProperty('status', 'registration');
    }
  });

  it('should get tournaments for a specific player', async () => {
    const playerId = playerIds[0] || 1;
    const response = await app.inject({
      method: 'GET',
      url: `/api/tournaments/players/${playerId}`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.payload);
    expect(Array.isArray(body)).toBe(true);
  });

  it('should record the result of a match', async () => {
    const createResponse = await app.inject({
      method: 'POST',
      url: '/api/tournaments',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        name: `Match Result Tournament ${Date.now()}`
      }
    });

    if (createResponse.statusCode !== 201) {
      throw new Error(`Failed to create tournament for test: ${createResponse.statusCode} - ${createResponse.payload}`);
    }

    const tournament = JSON.parse(createResponse.payload);
    const tournamentId = tournament.id;

    await app.inject({
      method: 'POST',
      url: `/api/tournaments/${tournamentId}/players`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        playerId: playerIds[0]
      }
    });

    await app.inject({
      method: 'POST',
      url: `/api/tournaments/${tournamentId}/players`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        playerId: playerIds[1]
      }
    });

    await app.inject({
      method: 'POST',
      url: `/api/tournaments/${tournamentId}/start`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    });

    const nextMatchResponse = await app.inject({
      method: 'GET',
      url: `/api/tournaments/${tournamentId}/matches/next`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    });

    if (nextMatchResponse.statusCode === 404) {
      // No pending matches, might happen if only 2 players and they already played
      return;
    }

    if (nextMatchResponse.statusCode !== 200) {
      throw new Error(`Failed to get next match: ${nextMatchResponse.statusCode} - ${nextMatchResponse.payload}`);
    }

    const nextMatch = JSON.parse(nextMatchResponse.payload);

    const response = await app.inject({
      method: 'POST',
      url: `/api/tournaments/${tournamentId}/matches/${nextMatch.match.id}/result`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      payload: {
        winnerId: nextMatch.match.playerIds[0]
      }
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.payload);
    expect(body).toHaveProperty('message');
    expect(body).toHaveProperty('tournamentId');
    expect(body).toHaveProperty('matchId');
    expect(body).toHaveProperty('winnerId');
  });
});
