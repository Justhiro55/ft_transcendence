import { Tournament, TournamentEntity, TournamentStatus, MatchStatus, TournamentMatch } from '../../domain/entities/Tournament.js';
import { TournamentRepository } from '../../application/ports/TournamentRepository.js';
import { PrismaClient } from '../../generated/prisma/index.js';

type PrismaTournament = {
  id: number;
  name: string;
  ownerId: number | null;
  createdAt: Date;
  updatedAt: Date;
  status: string;
  currentRound: number;
  winnerId: number | null;
  players: {
    id: number;
    alias: string;
    tournamentId: number;
    userId: number | null;
    createdAt: Date;
    updatedAt: Date;
  }[];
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

      if (tournament.ownerId) {
        createData.ownerId = tournament.ownerId;
      }

      if (tournament.winnerId) {
        createData.winnerId = tournament.winnerId;
      }

      const createdTournament = await tx.tournament.create({
        data: createData
      });

      tournament.id = createdTournament.id;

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

      if (tournament.ownerId) {
        updateData.ownerId = tournament.ownerId;
      }

      if (tournament.winnerId) {
        updateData.winnerId = tournament.winnerId;
      }

      await tx.tournament.update({
        where: { id: tournament.id },
        data: updateData
      });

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
        const matches = await tx.tournamentMatch.findMany({
          where: { tournamentId: id },
          select: { gameId: true }
        });

        const gameIds = matches.filter(match => match.gameId).map(match => match.gameId!);

        for (const gameId of gameIds) {
          await tx.gamePlayer.deleteMany({
            where: { gameId }
          });

          await tx.gameState.deleteMany({
            where: { gameId }
          });
        }

        // 外部キー制約を回避するため、参照を先にnullに設定
        // ゲームの勝者をnullに設定
        if (gameIds.length > 0) {
          await tx.game.updateMany({
            where: { id: { in: gameIds } },
            data: { winnerId: null }
          });
        }

        // トーナメントの勝者をnullに設定
        await tx.tournament.update({
          where: { id },
          data: { winnerId: null }
        });

        // トーナメントマッチの参照をnullに設定
        await tx.tournamentMatch.updateMany({
          where: { tournamentId: id },
          data: {
            player1Id: null,
            player2Id: null,
            winnerId: null
          }
        });

        // ゲームを削除
        if (gameIds.length > 0) {
          await tx.game.deleteMany({
            where: { id: { in: gameIds } }
          });
        }

        // トーナメントマッチを削除
        await tx.tournamentMatch.deleteMany({
          where: { tournamentId: id }
        });

        // キューエントリを削除
        await tx.queueEntry.deleteMany({
          where: {
            player: {
              tournamentId: id
            }
          }
        });

        // プレイヤーを削除
        await tx.player.deleteMany({
          where: { tournamentId: id }
        });

        // 最後にトーナメント自体を削除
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
    const players = await this.prisma.player.findMany({
      where: { userId: playerId },
      include: {
        tournament: {
          include: {
            players: true,
            matches: true
          }
        }
      }
    });

    const tournamentMap = new Map<number, PrismaTournament>();
    players.forEach(player => {
      if (!tournamentMap.has(player.tournament.id)) {
        tournamentMap.set(player.tournament.id, player.tournament);
      }
    });

    return Array.from(tournamentMap.values()).map((tournament) => this.mapToDomain(tournament));
  }

  private mapToDomain(tournament: PrismaTournament): Tournament {
    const playerIds = tournament.players.map((p) => p.id);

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

    const tempTournament = new TournamentEntity({
      name: tournament.name,
      ownerId: tournament.ownerId || undefined
    });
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
