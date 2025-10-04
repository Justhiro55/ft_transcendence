import { FastifyRequest, FastifyReply } from 'fastify';
import { TournamentService } from '../../application/services/TournamentService.js';

export class TournamentController {
  constructor(private tournamentService: TournamentService) {}

  async createTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { name, ownerAlias } = request.body as { name: string; ownerAlias?: string };
      const ownerId = (request as any).user?.id;

      if (!name) {
        reply.code(400).send({ error: 'Tournament name is required' });
        return;
      }

      if (!ownerId) {
        reply.code(401).send({ error: 'Authentication required to create tournament' });
        return;
      }

      const tournament = await this.tournamentService.createTournament(name, ownerId, ownerAlias);
      reply.code(201).send(tournament);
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

  async getTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const tournament = await this.tournamentService.getTournament(parseInt(id, 10));

      if (!tournament) {
        reply.code(404).send({ error: `Tournament with id ${id} not found` });
        return;
      }

      // ownerIdがundefinedの場合はtournament.ownerIdを明示的にセット
      if (typeof tournament.ownerId === 'undefined' && tournament?.ownerId !== undefined) {
        tournament.ownerId = tournament.ownerId;
      }

      reply.code(200).send(tournament);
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
      const tournaments = await this.tournamentService.getTournamentsByPlayerId(parseInt(playerId, 10));
      reply.code(200).send(tournaments);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async registerPlayerForTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const { alias } = request.body as { alias: string };
      const userId = (request as any).user?.id;

      if (!alias) {
        reply.code(400).send({ error: 'Player alias is required' });
        return;
      }

      if (!userId) {
        reply.code(401).send({ error: 'Authentication required to register for tournament' });
        return;
      }

      const player = await this.tournamentService.registerPlayerForTournament(parseInt(id, 10), alias, userId);
      reply.code(201).send(player);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async getTournamentPlayers(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const players = await this.tournamentService.getTournamentPlayers(parseInt(id, 10));
      reply.code(200).send(players);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async removePlayerFromTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id, playerId } = request.params as { id: string; playerId: string };

      const tournament = await this.tournamentService.removePlayerFromTournament(parseInt(id, 10), parseInt(playerId, 10));
      reply.code(200).send({
        message: 'Player removed from tournament successfully',
        tournamentId: id,
        playerId
      });
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async startTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const userId = (request as any).user?.id;

      if (!userId) {
        reply.code(401).send({ error: 'Authentication required to start tournament' });
        return;
      }

      const tournament = await this.tournamentService.startTournament(parseInt(id, 10), userId);
      reply.code(200).send({
        message: 'Tournament started successfully',
        tournamentId: id,
        status: tournament.status
      });
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async getCurrentRoundMatches(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const currentRoundMatches = await this.tournamentService.getCurrentRoundMatches(parseInt(id, 10));
      reply.code(200).send(currentRoundMatches);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async createGameForMatch(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id, matchId } = request.params as { id: string; matchId: string };
      const userId = (request as any).user?.id;

      if (!userId) {
        reply.code(401).send({ error: 'Authentication required to start game' });
        return;
      }

      const result = await this.tournamentService.createGameForMatch(parseInt(id, 10), matchId, userId);

      reply.code(200).send({
        match: result.match,
        game: result.game
      });
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async setMatchResult(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id, matchId } = request.params as { id: string; matchId: string };
      const { winnerId } = request.body as { winnerId: string };

      if (!winnerId) {
        reply.code(400).send({ error: 'Winner ID is required' });
        return;
      }

      const tournament = await this.tournamentService.setMatchResult(parseInt(id, 10), matchId, parseInt(winnerId, 10));
      reply.code(200).send({
        message: 'Match result set successfully',
        tournamentId: id,
        matchId,
        winnerId
      });
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async announceTournamentMatches(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const announcement = await this.tournamentService.announceTournamentMatches(parseInt(id, 10));
      reply.code(200).send(announcement);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async deleteTournament(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const userId = (request as any).user?.id;
      const result = await this.tournamentService.deleteTournament(parseInt(id, 10), userId);

      if (!result) {
        reply.code(404).send({ error: `Tournament with id ${id} not found` });
        return;
      }

      reply.code(200).send({
        success: true,
        message: `Tournament with id ${id} deleted successfully`
      });
    } catch (error) {
      if (error && (error as Error).message && ((error as Error).message === 'tournamet is going' || (error as Error).message === "to delete tournament is able by owner")) {
        reply.code(404).send({ error: (error as Error).message });
      }
      reply.code(500).send({ error: (error as Error).message });
    }
  }
}
