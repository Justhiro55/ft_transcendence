import { Store } from '@shared/store/Store.js';

export interface TournamentState {
  currentTournamentId: number | null;
  isGameActive: boolean;
  currentMatch: {
    id: string;
    players: Array<{
      id: number;
      name: string;
      score: number;
    }>;
  } | null;
  gameId: string | null;
}

export interface TournamentMatch {
  id: string;
  player1Id: number;
  player2Id: number;
  player1Name: string;
  player2Name: string;
  status: string;
  winnerId?: number;
  gameId?: string;
}

const initialTournamentState: TournamentState = {
  currentTournamentId: null,
  isGameActive: false,
  currentMatch: null,
  gameId: null
};

class TournamentStoreImpl {
  private store: Store<TournamentState>;

  constructor() {
    this.store = new Store<TournamentState>(initialTournamentState, 'tournament-state');
  }

  setCurrentTournament(tournamentId: number): void {
    this.store.setState({ currentTournamentId: tournamentId });
  }

  setGameActive(isActive: boolean): void {
    this.store.setState({ isGameActive: isActive });
  }

  setCurrentMatch(match: TournamentState['currentMatch']): void {
    this.store.setState({ currentMatch: match });
  }

  setGameId(gameId: string | null): void {
    this.store.setState({ gameId });
  }

  reset(): void {
    this.store.reset(initialTournamentState);
  }

  subscribe(listener: (state: TournamentState) => void): () => void {
    return this.store.subscribe(listener);
  }

  getState(): TournamentState {
    return this.store.getState();
  }
}

export const TournamentStore = new TournamentStoreImpl();
