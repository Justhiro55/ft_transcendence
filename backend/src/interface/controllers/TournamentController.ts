import { FastifyRequest, FastifyReply } from 'fastify';
import { TournamentService } from '../../application/services/TournamentService.js';

export class TournamentController {
  constructor(private tournamentService: TournamentService) {}

  async createTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { name } = request.body as { name: string };

      if (!name) {
        reply.code(400).send({ error: 'Tournament name is required' });
        return;
      }

      const tournament = await this.tournamentService.createTournament(name);
      reply.code(201).send(tournament);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async getTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const tournament = await this.tournamentService.getTournament(id);

      if (!tournament) {
        reply.code(404).send({ error: `Tournament with id ${id} not found` });
        return;
      }

      reply.code(200).send(tournament);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async getAllTournaments(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const tournaments = await this.tournamentService.getAllTournaments();
      reply.code(200).send(tournaments);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async getTournamentsByStatus(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { status } = request.params as { status: string };
      const tournaments = await this.tournamentService.getTournamentsByStatus(status);
      reply.code(200).send(tournaments);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async getTournamentsByPlayerId(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { playerId } = request.params as { playerId: string };
      const tournaments = await this.tournamentService.getTournamentsByPlayerId(playerId);
      reply.code(200).send(tournaments);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async addPlayerToTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const { playerId } = request.body as { playerId: string };

      if (!playerId) {
        reply.code(400).send({ error: 'Player ID is required' });
        return;
      }

      const tournament = await this.tournamentService.addPlayerToTournament(id, playerId);
      reply.code(200).send(tournament);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async removePlayerFromTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const { playerId } = request.body as { playerId: string };

      if (!playerId) {
        reply.code(400).send({ error: 'Player ID is required' });
        return;
      }

      const tournament = await this.tournamentService.removePlayerFromTournament(id, playerId);
      reply.code(200).send(tournament);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async startTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const tournament = await this.tournamentService.startTournament(id);
      reply.code(200).send(tournament);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async createGameForMatch(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id, matchId } = request.params as { id: string, matchId: string };
      const tournament = await this.tournamentService.createGameForMatch(id, matchId);
      reply.code(200).send(tournament);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async setMatchResult(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id, matchId } = request.params as { id: string, matchId: string };
      const { winnerId } = request.body as { winnerId: string };

      if (!winnerId) {
        reply.code(400).send({ error: 'Winner ID is required' });
        return;
      }

      const tournament = await this.tournamentService.setMatchResult(id, matchId, winnerId);
      reply.code(200).send(tournament);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async getCurrentRoundMatches(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const result = await this.tournamentService.getCurrentRoundMatches(id);

      if (!result) {
        reply.code(404).send({ error: 'No current round matches found' });
        return;
      }

      reply.code(200).send(result);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async deleteTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const result = await this.tournamentService.deleteTournament(id);

      if (!result) {
        reply.code(404).send({ error: `Tournament with id ${id} not found` });
        return;
      }

      reply.code(204).send();
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }
}
