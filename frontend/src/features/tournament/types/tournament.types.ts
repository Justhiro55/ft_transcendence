import type { GameState } from '@features/game/types/index.js';

export type { GameState };

export interface Player {
  id: number;
  alias: string;
  userId?: number;
  avatar?: string | null;
  displayName?: string | null;
  game?: {
    id: string;
    status: string;
    player1Id?: string;
    player2Id?: string;
    state?: GameState;
  };
}

export interface TournamentInfo {
  id: number;
  name: string;
  status: string;
  ownerId?: number;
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
    player1Id?: string;
    player2Id?: string;
    state?: GameState;
  };
}

export interface AnnouncementData {
  currentMatches: TournamentMatch[];
  nextMatches: TournamentMatch[];
  round: number;
  totalRounds: number;
}

// Extended state interface following auth pattern
export interface TournamentState {
  // List state
  tournaments: TournamentInfo[];
  listLoading: boolean;
  listError: string | null;

  // Detail state (existing)
  tournament: TournamentInfo | null;
  announcement: AnnouncementData | null;
  allMatches: TournamentMatch[];
  isGameActive: boolean;
  currentMatch: TournamentMatch | null;
  loading: boolean;
  error: string | null;

  // Common state
  success: string | null;
}

// Updated actions interface
export interface TournamentActions {
  // List actions
  loadTournaments(): Promise<void>;
  createTournament(name: string): Promise<void>;
  deleteTournament(id: number): Promise<void>;

  // Detail actions (existing, enhanced)
  loadTournament(id: number): Promise<void>;
  registerPlayer(alias: string): Promise<void>;
  removePlayer(player: Player): Promise<void>;
  startTournament(): Promise<void>;

  // Game actions
  startGame(gameId: string, match: TournamentMatch): void;
  endGame(skipReload?: boolean): Promise<void>;
  updateGameState(gameId: string, state: GameState): Promise<void>;
  setMatchResult(matchId: string, winnerId: number): Promise<void>;

  // Utility actions
  resetState(): void;
  resetListState(): void;
  resetDetailState(): void;
  clearErrors(): void;
}

// Legacy interface for backward compatibility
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
  updateGameState: (gameId: string, gameState: GameState) => Promise<void>;
  setMatchResult: (matchId: string, winnerId: number) => Promise<void>;
}

export type TournamentStatus =
  | 'registration'
  | 'ongoing'
  | 'inProgress'
  | 'completed'
  | 'cancelled'
  | 'pending'
  | 'active';
export type MatchStatus =
  | 'pending'
  | 'ready'
  | 'announced'
  | 'in_progress'
  | 'ongoing'
  | 'finished'
  | 'completed'
  | 'cancelled';
export type BadgeColor = 'blue' | 'yellow' | 'green' | 'red' | 'gray' | 'orange' | 'teal' | 'cyan' | 'purple';
