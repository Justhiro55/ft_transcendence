import { Store } from '@shared/store/Store.js';
import type {
  TournamentDetailState,
  TournamentDetailActions,
  Player,
  TournamentMatch,
  AnnouncementData
} from '../types/index.js';
import { api } from '@shared/utils/api.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';

export class TournamentStore extends Store<TournamentDetailState> implements TournamentDetailActions {
  private notificationStore: NotificationStore;
  private readonly validTournamentSizes = [2, 4, 8, 16];

  constructor() {
    super({
      tournament: null,
      announcement: null,
      allMatches: [],
      isGameActive: false,
      currentMatch: null,
      loading: false,
      error: null
    });
    this.notificationStore = NotificationStore.getInstance();
  }

  getCurrentState(): TournamentDetailState {
    return super.getState();
  }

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
        loading: false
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

  private handleApiError(error: unknown, defaultMessage: string, alias?: string): void {
    let errorMessage = defaultMessage;

    if (error instanceof Error) {
      try {
        const parsedError = JSON.parse(error.message) as Record<string, unknown>;
        if (typeof parsedError.error === 'string') {
          errorMessage = parsedError.error;
        }
      } catch {
        if (error.message.includes('already taken') && alias) {
          errorMessage = `Alias "${alias}" is already taken in this tournament`;
        } else {
          errorMessage = error.message;
        }
      }
    } else if (typeof error === 'string') {
      try {
        const parsedError = JSON.parse(error) as Record<string, unknown>;
        if (typeof parsedError.error === 'string') {
          errorMessage = parsedError.error;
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

  async updateGameState(gameId: string, gameState: Record<string, unknown>): Promise<void> {
    await api.updateGameState(gameId, gameState);
  }

  async setMatchResult(matchId: string, winnerId: number): Promise<void> {
    const currentState = this.getState();
    if (!currentState.tournament) return;

    await api.setMatchResult(currentState.tournament.id, matchId, winnerId);
    this.notificationStore.success('Match result recorded!');
    await this.loadTournament(currentState.tournament.id);
  }
}
