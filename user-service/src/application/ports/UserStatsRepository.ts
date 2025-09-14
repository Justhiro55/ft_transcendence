export interface UserStatsRepository {
  create(data: { userId: number }): Promise<any>;
  findByUserId(userId: number): Promise<any | null>;
  update(userStats: any): Promise<any>;
  incrementWins(userId: number, isTournament: boolean): Promise<void>;
  incrementLosses(userId: number, isTournament: boolean): Promise<void>;
  recalculateStats(userId: number): Promise<void>;
  getLeaderboard(options: {
    limit: number;
    orderBy: 'wins' | 'winRate' | 'totalGames';
    order: 'asc' | 'desc';
  }): Promise<any[]>;
}