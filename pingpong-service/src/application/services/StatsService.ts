import { PrismaClient } from '../../generated/prisma/index.js';

export interface UserStats {
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
}

export interface MatchHistory {
  id: string;
  date: string;
  opponent: string;
  result: 'win' | 'loss';
  userScore: number;
  opponentScore: number;
  gameType: 'tournament' | '1v1';
  tournamentId?: number;
}

export class StatsService {
  constructor(private prisma: PrismaClient) {}

  async getUserStats(userId: number): Promise<UserStats> {
    // ユーザーが参加したゲームを取得
    const userGames = await this.prisma.game.findMany({
      where: {
        players: {
          some: {
            player: {
              userId: userId
            }
          }
        },
        status: 'finished'
      },
      include: {
        players: {
          include: {
            player: true
          }
        },
        winner: true
      }
    });

    let wins = 0;
    let losses = 0;

    userGames.forEach(game => {
      if (game.winner?.userId === userId) {
        wins++;
      } else {
        losses++;
      }
    });

    const totalGames = wins + losses;
    const winRate = totalGames > 0 ? (wins / totalGames) * 100 : 0;

    return {
      totalGames,
      wins,
      losses,
      winRate
    };
  }

  async getMatchHistory(userId: number): Promise<MatchHistory[]> {
    const userGames = await this.prisma.game.findMany({
      where: {
        players: {
          some: {
            player: {
              userId: userId
            }
          }
        },
        status: 'finished'
      },
      include: {
        players: {
          include: {
            player: true
          }
        },
        winner: true,
        tournament_matches: {
          include: {
            tournament: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    const matchHistory: MatchHistory[] = [];

    for (const game of userGames) {
      const userPlayer = game.players.find(p => p.player.userId === userId);
      const opponentPlayer = game.players.find(p => p.player.userId !== userId);
      
      if (!userPlayer || !opponentPlayer) continue;

      const isWin = game.winner?.userId === userId;
      const gameType = game.tournament_matches.length > 0 ? 'tournament' : '1v1';
      const tournamentId = game.tournament_matches[0]?.tournament?.id;

      // 対戦相手の名前を取得（display nameまたはemail）
      const opponentName = await this.resolvePlayerName(opponentPlayer.player);

      matchHistory.push({
        id: game.id,
        date: game.createdAt.toISOString(),
        opponent: opponentName,
        result: isWin ? 'win' : 'loss',
        userScore: userPlayer.score,
        opponentScore: opponentPlayer.score,
        gameType,
        tournamentId
      });
    }

    return matchHistory;
  }

  async getLeaderboard(): Promise<Array<{
    userId: number;
    username: string;
    totalGames: number;
    wins: number;
    losses: number;
    winRate: number;
  }>> {
    // 現在参加しているユーザーIDの一覧を取得
    const activeUsers = await this.prisma.player.findMany({
      where: {
        userId: {
          not: null
        }
      },
      select: {
        userId: true
      },
      distinct: ['userId']
    });

    const leaderboard = [];
    
    for (const user of activeUsers) {
      if (user.userId) {
        const stats = await this.getUserStats(user.userId);
        
        // ユーザー名を取得（最初に見つかったプレイヤーのaliasを使用）
        const player = await this.prisma.player.findFirst({
          where: {
            userId: user.userId
          }
        });

        leaderboard.push({
          userId: user.userId,
          username: player?.alias || `User ${user.userId}`,
          ...stats
        });
      }
    }

    // 勝率でソート
    leaderboard.sort((a, b) => {
      if (a.totalGames === 0 && b.totalGames === 0) return 0;
      if (a.totalGames === 0) return 1;
      if (b.totalGames === 0) return -1;
      return b.winRate - a.winRate;
    });

    return leaderboard;
  }

  private async resolvePlayerName(player: any): Promise<string> {
    // player.aliasがdisplay nameまたはemailを含んでいる
    // 現在の実装では、aliasをそのまま使用
    // 将来的にはuser-serviceと連携してdisplay nameを取得する予定
    return player.alias;
  }
}