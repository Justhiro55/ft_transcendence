import { GameRepository } from '../../application/ports/GameRepository.js';
import { Game, GameStatus, GameEntity, TournamentMatchInterface } from '../../domain/entities/Game.js';
import { PrismaClient, TournamentMatch } from '../../generated/prisma/index.js';

export class PrismaGameRepository implements GameRepository {
  constructor(private prisma: PrismaClient) {}

  async create(game: Game): Promise<Game> {
    await this.save(game);
    return game;
  }

  async findById(id: string): Promise<Game | null> {
    const game = await this.prisma.game.findUnique({
      where: { id },
      include: {
        players: true,
        state: true,
        tournament_matches: true,
      }
    });

    if (!game) {
      return null;
    }

    const statePlayers = game.state ? JSON.parse(game.state.players) : [];
    const stateBall = game.state ? JSON.parse(game.state.ball) : null;
    const metadata = game.metadata ? JSON.parse(game.metadata) : {};

    let matches: TournamentMatchInterface[] | undefined = undefined;
    if (game.tournament_matches) {
      matches = [];
    }
    for (const it of game.tournament_matches) {
      matches?.push({
        id: it.id,
        tournamentId: it.tournamentId,
        gameId: it.gameId || undefined,
        round: it.round,
        player1Id: it.player1Id || undefined,
        player2Id: it.player2Id || undefined,
        winnerId: it.winnerId || undefined,
        nextMatchId: it.nextMatchId || undefined,
        status: it.status,
      })
    }


    return {
      id: game.id,
      createdAt: game.createdAt,
      updatedAt: game.updatedAt,
      status: game.status as GameStatus,
      players: game.players.map(p => p.playerId),
      winner: game.winnerId || undefined,
      state: {
        players: statePlayers,
        ball: stateBall,
        lastUpdate: game.state?.lastUpdate || new Date()
      },
      metadata,
      tournamentMatches: matches,
    };
  }

  async findAll(): Promise<Game[]> {
    const games = await this.prisma.game.findMany({
      include: {
        players: true,
        state: true
      }
    });

    return games.map(game => {
      const statePlayers = game.state ? JSON.parse(game.state.players) : [];
      const stateBall = game.state ? JSON.parse(game.state.ball) : null;
      const metadata = game.metadata ? JSON.parse(game.metadata) : {};

      return {
        id: game.id,
        createdAt: game.createdAt,
        updatedAt: game.updatedAt,
        status: game.status as GameStatus,
        players: game.players.map(p => p.playerId),
        winner: game.winnerId || undefined,
        state: {
          players: statePlayers,
          ball: stateBall,
          lastUpdate: game.state?.lastUpdate || new Date()
        },
        metadata
      };
    });
  }

  async update(game: Game): Promise<Game> {
    await this.save(game);
    return game;
  }

  async delete(id: string): Promise<boolean> {
    try {
      await this.prisma.game.delete({
        where: { id }
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  async findByPlayerId(playerId: number): Promise<Game[]> {
    const gamePlayers = await this.prisma.gamePlayer.findMany({
      where: { playerId }
    });

    if (gamePlayers.length === 0) {
      return [];
    }

    const gameIds = gamePlayers.map(gp => gp.gameId);

    const games = await this.prisma.game.findMany({
      where: {
        id: {
          in: gameIds
        }
      },
      include: {
        players: true,
        state: true
      }
    });

    return games.map(game => {
      const statePlayers = game.state ? JSON.parse(game.state.players) : [];
      const stateBall = game.state ? JSON.parse(game.state.ball) : null;
      const metadata = game.metadata ? JSON.parse(game.metadata) : {};

      return {
        id: game.id,
        createdAt: game.createdAt,
        updatedAt: game.updatedAt,
        status: game.status as GameStatus,
        players: game.players.map((p) => p.playerId),
        winner: game.winnerId || undefined,
        state: {
          players: statePlayers,
          ball: stateBall,
          lastUpdate: game.state?.lastUpdate || new Date()
        },
        metadata
      };
    });
  }

  async findActiveByPlayerId(playerId: number): Promise<Game[]> {
    const gamePlayers = await this.prisma.gamePlayer.findMany({
      where: { playerId }
    });

    if (gamePlayers.length === 0) {
      return [];
    }

    const gameIds = gamePlayers.map(gp => gp.gameId);

    const games = await this.prisma.game.findMany({
      where: {
        id: {
          in: gameIds
        },
        status: {
          not: GameStatus.FINISHED
        }
      },
      include: {
        players: true,
        state: true
      }
    });

    return games.map(game => {
      const statePlayers = game.state ? JSON.parse(game.state.players) : [];
      const stateBall = game.state ? JSON.parse(game.state.ball) : null;
      const metadata = game.metadata ? JSON.parse(game.metadata) : {};

      return {
        id: game.id,
        createdAt: game.createdAt,
        updatedAt: game.updatedAt,
        status: game.status as GameStatus,
        players: game.players.map((p) => p.playerId),
        winner: game.winnerId || undefined,
        state: {
          players: statePlayers,
          ball: stateBall,
          lastUpdate: game.state?.lastUpdate || new Date()
        },
        metadata
      };
    });
  }

  private async save(game: Game): Promise<void> {
    const metadata = game.metadata ? JSON.stringify(game.metadata) : null;
    const statePlayers = JSON.stringify(game.state.players);
    const stateBall = JSON.stringify(game.state.ball);

    await this.prisma.$transaction(async (tx) => {
      const createData: any = {
        id: game.id,
        status: game.status,
        type: game.metadata?.type || 'standard',
        matchId: game.metadata?.matchId,
        metadata,
        createdAt: game.createdAt || new Date(),
        updatedAt: game.updatedAt || new Date()
      };

      const updateData: any = {
        status: game.status,
        metadata,
        updatedAt: new Date()
      };

      if (game.winner) {
        createData.winnerId = game.winner;
        updateData.winnerId = game.winner;
      }

      await tx.game.upsert({
        where: { id: game.id },
        create: createData,
        update: updateData
      });

      await tx.gameState.upsert({
        where: { gameId: game.id },
        create: {
          gameId: game.id,
          players: statePlayers,
          ball: stateBall,
          lastUpdate: game.state.lastUpdate
        },
        update: {
          players: statePlayers,
          ball: stateBall,
          lastUpdate: game.state.lastUpdate
        }
      });

      await tx.gamePlayer.deleteMany({
        where: { gameId: game.id }
      });

      for (const playerId of game.players) {
        const score = game.state.players.find((p) => p.id === playerId)?.score || 0;
        await tx.gamePlayer.create({
          data: {
            gameId: game.id,
            playerId,
            score
          }
        });
      }
    });
  }
}
