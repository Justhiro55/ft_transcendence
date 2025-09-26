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

export interface UserStats {
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
}

export interface StatsState {
  stats: UserStats | null;
  matchHistory: MatchHistory[];
  isLoadingStats: boolean;
  isLoadingHistory: boolean;
  statsError: string | null;
  historyError: string | null;
}