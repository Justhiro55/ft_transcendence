import { TournamentRepository } from '../../application/ports/TournamentRepository.js';
import { Tournament, TournamentEntity, TournamentMatch, TournamentStatus, MatchStatus } from '../../domain/entities/Tournament.js';
import { PrismaClient } from '../../generated/prisma/index.js';

type PrismaTournament = {
  id: number;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  status: string;
  currentRound: number;
  winnerId: number | null;
  players: { playerId: number }[];
  matches: {
    id: string;
    gameId: string | null;
    round: number;
    player1Id: number | null;
    player2Id: number | null;
    winnerId: number | null;
    nextMatchId: string | null;
    status: string;
  }[];
};

export class PrismaTournamentRepository implements TournamentRepository {
  constructor(private prisma: PrismaClient) {}

  async create(tournament: Tournament): Promise<Tournament> {
    await this.prisma.$transaction(async (tx) => {
      const createData: any = {
        name: tournament.name,
        status: tournament.status,
        currentRound: tournament.currentRound
      };

      if (tournament.winnerId) {
        createData.winnerId = tournament.winnerId;
      }

      const createdTournament = await tx.tournament.create({
        data: createData
      });

      tournament.id = createdTournament.id;

      for (const playerId of tournament.players) {
        await tx.tournamentPlayer.create({
          data: {
            tournamentId: tournament.id,
            playerId
          }
        });
      }

      for (const match of tournament.matches) {
        await tx.tournamentMatch.create({
          data: {
            id: match.id,
            tournamentId: tournament.id,
            gameId: match.gameId,
            round: match.round,
            player1Id: match.playerIds[0] || null,
            player2Id: match.playerIds[1] || null,
            winnerId: match.winnerId,
            nextMatchId: match.nextMatchId,
            status: match.status
          }
        });
      }
    });

    return tournament;
  }

  async findById(id: number): Promise<Tournament | null> {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id },
      include: {
        players: true,
        matches: true
      }
    });

    if (!tournament) {
      return null;
    }

    return this.mapToDomain(tournament);
  }

  async findAll(): Promise<Tournament[]> {
    const tournaments = await this.prisma.tournament.findMany({
      include: {
        players: true,
        matches: true
      }
    });

    return tournaments.map((tournament) => this.mapToDomain(tournament));
  }

  async findByStatus(status: string): Promise<Tournament[]> {
    const tournaments = await this.prisma.tournament.findMany({
      where: { status },
      include: {
        players: true,
        matches: true
      }
    });

    return tournaments.map((tournament) => this.mapToDomain(tournament));
  }

  async update(tournament: Tournament): Promise<Tournament> {
    await this.prisma.$transaction(async (tx) => {
      const updateData: any = {
        name: tournament.name,
        status: tournament.status,
        currentRound: tournament.currentRound
      };

      if (tournament.winnerId) {
        updateData.winnerId = tournament.winnerId;
      }

      await tx.tournament.update({
        where: { id: tournament.id },
        data: updateData
      });

      await tx.tournamentPlayer.deleteMany({
        where: { tournamentId: tournament.id }
      });

      for (const playerId of tournament.players) {
        await tx.tournamentPlayer.create({
          data: {
            tournamentId: tournament.id,
            playerId
          }
        });
      }

      await tx.tournamentMatch.deleteMany({
        where: { tournamentId: tournament.id }
      });

      for (const match of tournament.matches) {
        await tx.tournamentMatch.create({
          data: {
            id: match.id,
            tournamentId: tournament.id,
            gameId: match.gameId,
            round: match.round,
            player1Id: match.playerIds[0] || null,
            player2Id: match.playerIds[1] || null,
            winnerId: match.winnerId,
            nextMatchId: match.nextMatchId,
            status: match.status
          }
        });
      }
    });

    return tournament;
  }

  async delete(id: number): Promise<boolean> {
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.tournamentMatch.deleteMany({
          where: { tournamentId: id }
        });

        await tx.tournamentPlayer.deleteMany({
          where: { tournamentId: id }
        });

        await tx.tournament.delete({
          where: { id }
        });
      });

      return true;
    } catch (error) {
      console.error("Error deleting tournament:", error);
      return false;
    }
  }

  async findByPlayerId(playerId: number): Promise<Tournament[]> {
    const tournamentPlayers = await this.prisma.tournamentPlayer.findMany({
      where: { playerId },
      include: {
        tournament: {
          include: {
            players: true,
            matches: true
          }
        }
      }
    });

    return tournamentPlayers.map((tp) => this.mapToDomain(tp.tournament));
  }

  private mapToDomain(tournament: PrismaTournament): Tournament {
    const playerIds = tournament.players.map((p: { playerId: number }) => p.playerId);

    const matches: TournamentMatch[] = tournament.matches.map((match) => {
      const playerIds: number[] = [];
      if (match.player1Id) playerIds.push(match.player1Id);
      if (match.player2Id) playerIds.push(match.player2Id);

      return {
        id: match.id,
        gameId: match.gameId || undefined,
        round: match.round,
        playerIds: playerIds,
        winnerId: match.winnerId || undefined,
        nextMatchId: match.nextMatchId || undefined,
        status: match.status as MatchStatus
      };
    });

    const tempTournament = new TournamentEntity({ name: tournament.name });
    tempTournament.id = tournament.id;
    tempTournament.createdAt = tournament.createdAt;
    tempTournament.updatedAt = tournament.updatedAt;
    tempTournament.status = tournament.status as TournamentStatus;
    tempTournament.players = playerIds;
    tempTournament.matches = matches;
    tempTournament.currentRound = tournament.currentRound;
    tempTournament.winnerId = tournament.winnerId || undefined;

    return tempTournament;
  }
}
