import { Store } from '@shared/store/Store.js';
import type {
  TournamentState,
  TournamentActions,
  TournamentDetailState,
  Player,
  TournamentMatch,
  AnnouncementData,
  GameState
} from '../types/index.js';
import { api } from '@shared/utils/api.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import { UserStore } from '@features/user/store/UserStore.js';

// Enhanced TournamentStore following auth pattern
export class TournamentStore extends Store<TournamentState> implements TournamentActions {
  private notificationStore: NotificationStore;
  private readonly validTournamentSizes = [2, 4, 8, 16];

  constructor() {
    super({
      // List state
      tournaments: [],
      listLoading: false,
      listError: null,

      // Detail state
      tournament: null,
      announcement: null,
      allMatches: [],
      isGameActive: false,
      currentMatch: null,
      loading: false,
      error: null,

      // Common state
      success: null
    });
    this.notificationStore = NotificationStore.getInstance();
  }

  // =============================================================================
  // LIST ACTIONS
  // =============================================================================

  async loadTournaments(): Promise<void> {
    this.setState({ listLoading: true, listError: null });

    try {
      const tournaments = await api.getAllTournaments();
      this.setState({
        tournaments: tournaments || [],
        listLoading: false,
        listError: null
      });
    } catch (error) {
      console.error('Error loading tournaments:', error);
      this.setState({
        tournaments: [],
        listLoading: false,
        listError: 'Failed to load tournaments'
      });
    }
  }

  async createTournament(name: string): Promise<void> {
    if (!name.trim()) {
      this.notificationStore.error('Tournament name cannot be empty');
      return;
    }

    this.setState({ listLoading: true, listError: null });

    try {
      const ownerId = UserStore.getCurrentUser()?.id;
      if (!ownerId) {
        this.notificationStore.error('オーナーIDが取得できません');
        this.setState({ listLoading: false });
        return;
      }
      await api.createTournament(name, ownerId);
      this.setState({ success: `Tournament "${name}" created successfully!` });
      this.notificationStore.success(`Tournament "${name}" created successfully!`);

      // Reload tournaments list
      await this.loadTournaments();
    } catch (error) {
      console.error('Error creating tournament:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create tournament';
      this.setState({ listError: errorMessage, listLoading: false });
      this.notificationStore.error(errorMessage);
    }
  }

  async deleteTournament(tournamentId: number): Promise<void> {
    this.setState({ listLoading: true, listError: null });

    try {
      const success = await api.deleteTournament(tournamentId);
      if (success) {
        const tournament = this.getState().tournaments.find(t => t.id === tournamentId);
        const tournamentName = tournament?.name || `Tournament #${tournamentId}`;

        this.setState({ success: `Tournament "${tournamentName}" deleted successfully!` });
        this.notificationStore.success(`Tournament "${tournamentName}" deleted successfully!`);

        // Reload tournaments list
        await this.loadTournaments();
      } else {
        throw new Error('Failed to delete tournament');
      }
    } catch (error) {
      console.error('Error deleting tournament:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete tournament';
      this.setState({ listError: errorMessage, listLoading: false });
      this.notificationStore.error(errorMessage);
    }
  }

  // =============================================================================
  // DETAIL ACTIONS (Enhanced from existing)
  // =============================================================================

  async loadTournament(tournamentId: number): Promise<void> {
    this.setState({ loading: true, error: null });

    try {
      const tournamentData = await api.getTournamentById(tournamentId);
      if (!tournamentData) {
        throw new Error('Tournament data is null.');
      }

      let announcement: AnnouncementData | null = null;
      let allMatches: TournamentMatch[] = [];

      if (tournamentData.status === 'ongoing') {
        try {
          announcement = (await api.getTournamentAnnouncement(tournamentId)) as unknown as AnnouncementData;
          const currentRoundMatchesResponse = await api.getTournamentCurrentRound(tournamentId);

          if (Array.isArray(currentRoundMatchesResponse)) {
            allMatches = currentRoundMatchesResponse as unknown as TournamentMatch[];
          } else if (typeof currentRoundMatchesResponse === 'object' &&
                     currentRoundMatchesResponse !== null &&
                     'matches' in currentRoundMatchesResponse &&
                     Array.isArray((currentRoundMatchesResponse as Record<string, unknown>).matches)) {
            allMatches = (currentRoundMatchesResponse as { matches: TournamentMatch[] }).matches;
          }

          if (allMatches.length === 0 && announcement) {
            allMatches = [...announcement.currentMatches, ...announcement.nextMatches];
          }
        } catch (error) {
          console.error('Error loading tournament matches data:', error);
        }
      }

      this.setState({
        tournament: tournamentData,
        announcement,
        allMatches,
        loading: false,
        error: null
      });
    } catch (error) {
      console.error('Error loading tournament data:', error);
      this.setState({
        loading: false,
        error: 'Failed to load tournament data'
      });
    }
  }

  private validatePlayerAlias(alias: string): boolean {
    if (!alias || alias.trim() === '') {
      this.notificationStore.error('Player name cannot be empty');
      return false;
    }

    if (alias.length < 3 || alias.length > 20) {
      this.notificationStore.error('Player name must be between 3 and 20 characters');
      return false;
    }

    const validNameRegex = /^[A-Za-z0-9_-]+$/;
    if (!validNameRegex.test(alias)) {
      this.notificationStore.error('Player name can only contain letters, numbers, underscores, and hyphens');
      return false;
    }

    return true;
  }

  private handleApiError(error: unknown, defaultMessage: string, _alias?: string): void {
    let errorMessage = defaultMessage;

    if (error instanceof Error) {
      try {
        // Try to parse the error message as JSON
        const parsedError = JSON.parse(error.message) as Record<string, unknown>;
        if (typeof parsedError.error === 'string') {
          errorMessage = parsedError.error;
        } else if (typeof parsedError.message === 'string') {
          errorMessage = parsedError.message;
        }
      } catch {
        // If JSON parsing fails, use the error message directly
          errorMessage = error.message;
      }
    } else if (typeof error === 'string') {
      try {
        const parsedError = JSON.parse(error) as Record<string, unknown>;
        if (typeof parsedError.error === 'string') {
          errorMessage = parsedError.error;
        } else if (typeof parsedError.message === 'string') {
          errorMessage = parsedError.message;
        }
      } catch {
        errorMessage = error;
      }
    }

    this.notificationStore.error(errorMessage);
  }

  async registerPlayer(alias: string): Promise<void> {
    const currentState = this.getState();
    if (!currentState.tournament) return;

    if (!this.validatePlayerAlias(alias)) return;

    try {
      const result = await api.enrollInTournament(currentState.tournament.id.toString(), alias);
      if (result) {
        this.setState({ success: `Player "${alias}" registered successfully!` });
        this.notificationStore.success(`Player "${alias}" registered successfully!`);
        await this.loadTournament(currentState.tournament.id);
      } else {
        this.notificationStore.error('Failed to register player');
      }
    } catch (error: unknown) {
      console.error('Error registering player:', error);
      this.handleApiError(error, 'Failed to register player', alias);
    }
  }

  async removePlayer(player: Player): Promise<void> {
    const currentState = this.getState();
    if (!currentState.tournament) return;

    try {
      const success = await api.removePlayerFromTournament(currentState.tournament.id, player.id);
      if (success) {
        this.setState({ success: `Player "${player.alias}" removed successfully!` });
        this.notificationStore.success(`Player "${player.alias}" removed successfully!`);
        await this.loadTournament(currentState.tournament.id);
      } else {
        this.notificationStore.error('Failed to remove player');
      }
    } catch (error: unknown) {
      console.error('Error removing player:', error);
      this.notificationStore.error('Failed to remove player');
    }
  }

  async startTournament(): Promise<void> {
    const currentState = this.getState();
    if (!currentState.tournament) return;

    const playerCount = currentState.tournament.players?.length || 0;

    if (!this.validTournamentSizes.includes(playerCount)) {
      this.notificationStore.error(`Invalid tournament size! Must be exactly ${this.validTournamentSizes.join(', ')} players. Current: ${playerCount}`);
      return;
    }

    try {
      const success = await api.startTournament(currentState.tournament.id);
      if (success) {
        this.setState({ success: 'Tournament started successfully!' });
        this.notificationStore.success('Tournament started successfully!');
        await this.loadTournament(currentState.tournament.id);
      } else {
        this.notificationStore.error('Failed to start tournament');
      }
    } catch (error: unknown) {
      console.error('Error starting tournament:', error);
      this.notificationStore.error('Failed to start tournament');
    }
  }

  // =============================================================================
  // GAME ACTIONS
  // =============================================================================

  startGame(_gameId: string, match: TournamentMatch): void {
    this.setState({
      isGameActive: true,
      currentMatch: match
    });
  }

  async endGame(skipReload: boolean = false): Promise<void> {
    this.setState({
      isGameActive: false,
      currentMatch: null
    });

    if (!skipReload) {
      const currentState = this.getState();
      if (currentState.tournament) {
        await this.loadTournament(currentState.tournament.id);
      }
    }
  }

  async updateGameState(gameId: string, state: GameState): Promise<void> {
    await api.updateGameState(gameId, state);
  }

  async setMatchResult(matchId: string, winnerId: number): Promise<void> {
    const currentState = this.getState();
    if (!currentState.tournament) return;

    await api.setMatchResult(currentState.tournament.id, matchId, winnerId);
    this.setState({ success: 'Match result recorded!' });
    this.notificationStore.success('Match result recorded!');
    await this.loadTournament(currentState.tournament.id);
  }

  // =============================================================================
  // UTILITY ACTIONS
  // =============================================================================

  resetState(): void {
    this.setState({
      tournaments: [],
      listLoading: false,
      listError: null,
      tournament: null,
      announcement: null,
      allMatches: [],
      isGameActive: false,
      currentMatch: null,
      loading: false,
      error: null,
      success: null
    });
  }

  resetListState(): void {
    this.setState({
      tournaments: [],
      listLoading: false,
      listError: null,
      success: null
    });
  }

  resetDetailState(): void {
    this.setState({
      tournament: null,
      announcement: null,
      allMatches: [],
      isGameActive: false,
      currentMatch: null,
      loading: false,
      error: null,
      success: null
    });
  }

  clearErrors(): void {
    this.setState({
      listError: null,
      error: null
    });
  }

  // =============================================================================
  // BACKWARD COMPATIBILITY METHODS
  // =============================================================================

  getCurrentState(): TournamentDetailState {
    const state = this.getState();
    return {
      tournament: state.tournament,
      announcement: state.announcement,
      allMatches: state.allMatches,
      isGameActive: state.isGameActive,
      currentMatch: state.currentMatch,
      loading: state.loading,
      error: state.error
    };
  }
}

// Create singleton instance following auth pattern
export const tournamentStore = new TournamentStore();
