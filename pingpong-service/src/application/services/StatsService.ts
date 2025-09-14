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
    // 1. ユーザーが参加したゲーム（1v1）を取得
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

    // 2. ユーザーが参加したトーナメントマッチを取得
    const userTournamentMatches = await this.prisma.tournamentMatch.findMany({
      where: {
        OR: [
          {
            player1: {
              userId: userId
            }
          },
          {
            player2: {
              userId: userId
            }
          }
        ],
        status: 'finished'
      },
      include: {
        player1: true,
        player2: true,
        winner: true,
        game: {
          include: {
            players: {
              include: {
                player: true
              }
            }
          }
        }
      }
    });

    let wins = 0;
    let losses = 0;

    // ゲームからの統計
    userGames.forEach(game => {
      if (game.winner?.userId === userId) {
        wins++;
      } else {
        losses++;
      }
    });

    // トーナメントマッチからの統計
    userTournamentMatches.forEach(match => {
      if (match.winner?.userId === userId) {
        wins++;
      } else {
        // プレイヤー1または2として参加し、勝者でない場合は敗北
        if (match.player1?.userId === userId || match.player2?.userId === userId) {
          losses++;
        }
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
    const matchHistory: MatchHistory[] = [];

    // 1. 通常ゲーム（1v1）の履歴を取得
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

    // 2. トーナメントマッチの履歴を取得（ゲームがない場合も含む）
    const userTournamentMatches = await this.prisma.tournamentMatch.findMany({
      where: {
        OR: [
          {
            player1: {
              userId: userId
            }
          },
          {
            player2: {
              userId: userId
            }
          }
        ],
        status: 'finished'
      },
      include: {
        player1: true,
        player2: true,
        winner: true,
        tournament: true,
        game: {
          include: {
            players: {
              include: {
                player: true
              }
            }
          }
        }
      },
      orderBy: {
        id: 'desc' // マッチIDで降順ソート
      }
    });

    for (const match of userTournamentMatches) {
      // 既にゲーム経由で追加されている場合はスキップ
      if (match.game && matchHistory.some(h => h.id === match.game?.id)) {
        continue;
      }

      const isPlayer1 = match.player1?.userId === userId;
      const opponent = isPlayer1 ? match.player2 : match.player1;
      
      if (!opponent) continue;

      const isWin = match.winner?.userId === userId;
      const opponentName = await this.resolvePlayerName(opponent);

      // スコアを取得（ゲームがある場合）
      let userScore = 0;
      let opponentScore = 0;
      
      if (match.game?.players) {
        const userGamePlayer = match.game.players.find(p => p.player.userId === userId);
        const opponentGamePlayer = match.game.players.find(p => p.player.userId === opponent.userId);
        
        if (userGamePlayer) userScore = userGamePlayer.score;
        if (opponentGamePlayer) opponentScore = opponentGamePlayer.score;
      }

      matchHistory.push({
        id: match.id,
        date: new Date().toISOString(), // トーナメントマッチの日時（実際は作成日時がないため現在時刻）
        opponent: opponentName,
        result: isWin ? 'win' : 'loss',
        userScore,
        opponentScore,
        gameType: 'tournament',
        tournamentId: match.tournament.id
      });
    }

    // 日付でソート（新しい順）
    matchHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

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