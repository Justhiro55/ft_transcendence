export interface Player {
  id: number;
  alias: string;
  userId?: number;
}

export interface TournamentInfo {
  id: number;
  name: string;
  status: string;
  currentRound: number;
  winnerId?: number;
  createdAt: string;
  updatedAt: string;
  players?: Player[];
}

export interface TournamentMatch {
  id: string;
  round: number;
  players: Player[];
  winnerId?: number;
  status: string;
  nextMatchId?: string;
  gameId?: string;
  game?: {
    id: string;
    status: string;
    state?: Record<string, unknown>;
  };
}

export interface AnnouncementData {
  currentMatches: TournamentMatch[];
  nextMatches: TournamentMatch[];
  round: number;
  totalRounds: number;
}

export interface TournamentDetailState {
  tournament: TournamentInfo | null;
  announcement: AnnouncementData | null;
  allMatches: TournamentMatch[];
  isGameActive: boolean;
  currentMatch: TournamentMatch | null;
  loading: boolean;
  error: string | null;
}

export interface TournamentDetailActions {
  loadTournament: (id: number) => Promise<void>;
  registerPlayer: (alias: string) => Promise<void>;
  removePlayer: (player: Player) => Promise<void>;
  startTournament: () => Promise<void>;
  startGame: (gameId: string, match: TournamentMatch) => void;
  endGame: () => Promise<void>;
  updateGameState: (gameId: string, gameState: any) => Promise<void>;
  setMatchResult: (matchId: string, winnerId: number) => Promise<void>;
}
