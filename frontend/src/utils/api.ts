import { UserStore } from '../store/UserStore.js';
import { LoadingStore } from '../store/LoadingStore.js';
import { ErrorStore, type ApiError } from '../store/ErrorStore.js';

interface Player {
  id: number;
  alias: string;
}

interface User {
  id: string;
  email: string;
  isTwoFactorEnabled: boolean;
}

interface AuthResponse {
  token: string;
  user: User;
}

interface Tournament {
  id: number;
  name: string;
  status: string;
  currentRound: number;
  winnerId?: number;
  createdAt: string;
  updatedAt: string;
  players?: Player[];
  matches?: TournamentMatch[];
  nextMatch?: TournamentNextMatch | null;
}

interface TournamentNextMatch {
  id: string;
  round: number;
  players: Player[];
  status: string;
  winnerId?: number;
  nextMatchId?: string;
}

interface TournamentMatch {
  id: string;
  round: number;
  playerIds: number[];
  winnerId?: number;
  status: string;
  player1?: Player;
  player2?: Player;
  winner?: Player;
}

interface Game {
  id: string;
  player1Id: string;
  player2Id: string;
  player1Score: number;
  player2Score: number;
  status: string;
  createdAt: string;
}

interface UserWithProfile extends User {
  name?: string;
  avatarUrl?: string;
}

export class Api {
  private baseUrl: string;
  private loadingStore: LoadingStore;
  private errorStore: ErrorStore;

  constructor() {
    this.baseUrl = import.meta.env.VITE_API_URL || `https://localhost:${import.meta.env.VITE_BACKEND_PORT || 3000}/api`;
    this.loadingStore = LoadingStore.getInstance();
    this.errorStore = ErrorStore.getInstance();
  }

  private async fetchWithLoading<T>(
    url: string,
    options: RequestInit,
    loadingMessage?: string
  ): Promise<T> {
    this.loadingStore.setLoading(true, loadingMessage);
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        const errorText = await response.text();
        let errorData: ApiError;
        try {
          const parsed = JSON.parse(errorText) as Record<string, unknown>;
          errorData = {
            message: (parsed.error as string) || (parsed.message as string) || errorText || 'Request failed',
            status: response.status,
            details: parsed
          };
        } catch {
          errorData = {
            message: errorText || `HTTP ${response.status}: ${response.statusText}`,
            status: response.status
          };
        }
        throw errorData;
      }
      const data = await response.json();
      return data as T;
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'status' in error) {
        throw error;
      }
      const apiError = this.errorStore.parseApiError(error);
      throw apiError;
    } finally {
      this.loadingStore.setLoading(false);
    }
  }

  private handleApiError(error: unknown, context: string): void {
    const apiError = this.errorStore.parseApiError(error);
    this.errorStore.logError(apiError, context);
    this.errorStore.handleError(apiError);
  }

  private getAuthHeaders(includeContentType: boolean = true): Record<string, string> {
    const headers: Record<string, string> = {};

    if (includeContentType) {
      headers['Content-Type'] = 'application/json';
    }
    const token = UserStore.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  private getAuthOnlyHeaders(): Record<string, string> {
    return this.getAuthHeaders(false);
  }

  async login(email: string, password: string): Promise<AuthResponse | null> {
    try {
      const response = await fetch(`${this.baseUrl}/users/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Login failed: ${response.status} ${response.statusText}`, errorText);
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = (await response.json()) as AuthResponse;

      if (!data.token) {
        console.error('Login response missing token:', data);
        throw new Error('Login response missing token');
      }


      UserStore.login(data.token, {
        id: data.user?.id,
        email: data.user?.email,
        name: (data.user as UserWithProfile)?.name,
        avatarUrl: (data.user as UserWithProfile)?.avatarUrl
      });

      return data;
    } catch (error: unknown) {
      console.error('Login error:', error);
      return null;
    }
  }

  async register(email: string, password: string): Promise<{ userId?: number; message?: string } | null> {
    try {
      const response = await fetch(`${this.baseUrl}/users/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Registration failed: ${response.status} ${response.statusText}`, errorText);


        if (response.status === 409) {
          throw new Error('Email address is already in use. Please try a different email.');
        } else if (response.status === 400) {
          throw new Error('Invalid email or password format. Please check your input.');
        }

        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = (await response.json()) as { userId?: number; message?: string };
      return data;
    } catch (error: unknown) {
      console.error('Registration error:', error);
      if (error instanceof Error) throw error;
      throw new Error('Unknown registration error');
    }
  }

  logout(): void {
    UserStore.logout();
  }

  async getUserProfile(): Promise<User | null> {
    try {
      if (!UserStore.isAuthenticated()) {
        console.warn('Attempting to get user profile while not authenticated');
        return null;
      }

      const headers = this.getAuthOnlyHeaders();

      if (import.meta.env.DEV) {

      }

      const response = await fetch(`${this.baseUrl}/users/profile`, {
        headers: headers,
      });

      if (!response.ok) {
        if (response.status === 401) {
          console.warn('Authentication failed when getting profile, logging out');
          this.logout();
        }
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = (await response.json()) as User;
      return data;
    } catch (error: unknown) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  }

  async updateUserProfile(data: { isTwoFactorEnabled?: boolean }): Promise<Record<string, unknown> | null> {
    try {
      if (!UserStore.isAuthenticated()) {
        console.warn('Attempting to update user profile while not authenticated');
        return null;
      }

      const response = await fetch(`${this.baseUrl}/users/profile`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        if (response.status === 401) {
          console.warn('Authentication failed when updating profile, logging out');
          this.logout();
        }
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const responseData = (await response.json()) as Record<string, unknown>;


      if (typeof responseData.user === 'object' && responseData.user !== null) {
        const user = responseData.user as UserWithProfile;
        UserStore.updateUserInfo({
          id: user.id,
          email: user.email,
          name: user.name,
          avatarUrl: user.avatarUrl
        });
      }

      return responseData;
    } catch (error: unknown) {
      console.error('Error updating user profile:', error);
      return null;
    }
  }

  getUserPlayers(): never {
    throw new Error('User players are deprecated. Players are now tournament-specific.');
  }

  getAllPlayers(): never {
    throw new Error('Direct player listing is deprecated. Use getTournamentPlayers instead.');
  }

  async getPlayerById(playerId: number): Promise<Player | null> {
    try {
      const response = await fetch(`${this.baseUrl}/players/${playerId}`);
      if (!response.ok) return null;
      const data = (await response.json()) as Player;
      return data;
    } catch (error: unknown) {
      console.error('Error fetching player by id:', error);
      return null;
    }
  }

  async createPlayer(): Promise<Player | null> {
    try {
      const response = await fetch(`${this.baseUrl}/players`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as Player;
      return data;
    } catch (error: unknown) {
      console.error('Error creating player:', error);
      return null;
    }
  }

  async updatePlayer(id: number, data: Partial<Player>): Promise<Player | null> {
    try {
      const response = await fetch(`${this.baseUrl}/players/${id}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data),
      });
      if (!response.ok) return null;
      const result = (await response.json()) as Player;
      return result;
    } catch (error: unknown) {
      console.error('Error updating player:', error);
      return null;
    }
  }

  async deletePlayer(id: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/players/${id}`, {
        method: 'DELETE',
        headers: this.getAuthOnlyHeaders(),
      });
      return response.ok;
    } catch (error: unknown) {
      console.error('Error deleting player:', error);
      return false;
    }
  }

  async getAllTournaments(): Promise<Tournament[]> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments`);
      if (!response.ok) return [];
      const data = (await response.json()) as Tournament[];
      return data;
    } catch (error: unknown) {
      console.error('Error fetching tournaments:', error);
      return [];
    }
  }

  async getTournamentById(id: number): Promise<Tournament | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${id}`);
      if (!response.ok) return null;
      const data = (await response.json()) as Tournament;
      return data;
    } catch (error: unknown) {
      console.error('Error fetching tournament by id:', error);
      return null;
    }
  }

  async createTournament(name: string): Promise<Tournament | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ name }),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as Tournament;
      return data;
    } catch (error: unknown) {
      console.error('Error creating tournament:', error);
      return null;
    }
  }

  async registerPlayerForTournament(tournamentId: number, alias: string, userId?: string): Promise<Player | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/players`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ alias, userId }),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as Player;
      return data;
    } catch (error: unknown) {
      console.error('Error registering player for tournament:', error);
      return null;
    }
  }

  async removePlayerFromTournament(tournamentId: number, playerId: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/players/${playerId}`, {
        method: 'DELETE',
        headers: this.getAuthOnlyHeaders(),
      });
      return response.ok;
    } catch (error: unknown) {
      console.error('Error removing player from tournament:', error);
      return false;
    }
  }

  async startTournament(tournamentId: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/start`, {
        method: 'POST',
        headers: this.getAuthOnlyHeaders(),
      });
      return response.ok;
    } catch (error: unknown) {
      console.error('Error starting tournament:', error);
      return false;
    }
  }

  async getTournamentPlayers(tournamentId: number): Promise<Player[]> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/players`);
      if (!response.ok) return [];
      const data = (await response.json()) as Player[];
      return data;
    } catch (error: unknown) {
      console.error('Error fetching tournament players:', error);
      return [];
    }
  }

  async deleteTournament(id: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${id}`, {
        method: 'DELETE',
        headers: this.getAuthOnlyHeaders(),
      });
      return response.ok;
    } catch (error: unknown) {
      console.error('Error deleting tournament:', error);
      return false;
    }
  }

  async getTournamentMatches(tournamentId: number): Promise<Record<string, unknown>[]> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/matches`);
      if (!response.ok) return [];
      const data = (await response.json()) as Record<string, unknown>[];
      return data;
    } catch (error: unknown) {
      console.error('Error fetching tournament matches:', error);
      return [];
    }
  }

  async createGameForMatch(tournamentId: number, matchId: string): Promise<Record<string, unknown> | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/matches/${matchId}/game`, {
        method: 'POST',
        headers: this.getAuthOnlyHeaders(),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as Record<string, unknown>;
      return data;
    } catch (error: unknown) {
      console.error('Error creating game for match:', error);
      return null;
    }
  }

  async setMatchResult(tournamentId: number, matchId: string, winnerId: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/matches/${matchId}/result`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ winnerId }),
      });
      return response.ok;
    } catch (error: unknown) {
      console.error('Error setting match result:', error);
      return false;
    }
  }

  async endGame(gameId: string, winnerId: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/games/${gameId}/end`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ winnerId }),
      });
      return response.ok;
    } catch (error: unknown) {
      console.error('Error ending game:', error);
      return false;
    }
  }

  async getAllGames(): Promise<Game[]> {
    try {
      const response = await fetch(`${this.baseUrl}/games`);
      if (!response.ok) return [];
      const data = (await response.json()) as Game[];
      return data;
    } catch (error: unknown) {
      console.error('Error fetching games:', error);
      return [];
    }
  }

  async createGame(player1Id: string, player2Id: string): Promise<Game | null> {
    try {
      const response = await fetch(`${this.baseUrl}/games`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ player1Id, player2Id }),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as Game;
      return data;
    } catch (error: unknown) {
      console.error('Error creating game:', error);
      return null;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      return response.ok;
    } catch (error: unknown) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  async getTournamentAnnouncement(tournamentId: number): Promise<Record<string, unknown>> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/announce`);
      if (!response.ok) return {};
      const data = (await response.json()) as Record<string, unknown>;
      return data;
    } catch (error: unknown) {
      console.error('Error fetching tournament announcement:', error);
      return {};
    }
  }

  async getTournamentCurrentRound(tournamentId: number): Promise<Record<string, unknown>[]> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/current-round`);
      if (!response.ok) return [];
      const data = (await response.json()) as Record<string, unknown>[];
      return data;
    } catch (error: unknown) {
      console.error('Error fetching tournament current round:', error);
      return [];
    }
  }

  async createGameForTournamentMatch(tournamentId: number, matchId: string): Promise<Record<string, unknown> | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/matches/${matchId}/game`, {
        method: 'POST',
        headers: this.getAuthOnlyHeaders(),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as Record<string, unknown>;
      return data;
    } catch (error: unknown) {
      console.error('Error creating game for tournament match:', error);
      return null;
    }
  }

  async startGame(gameId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/games/${gameId}/start`, {
        method: 'POST',
        headers: this.getAuthOnlyHeaders(),
      });
      return response.ok;
    } catch (error: unknown) {
      console.error('Error starting game:', error);
      return false;
    }
  }

  async getGameById(gameId: string): Promise<Record<string, unknown> | null> {
    try {
      const response = await fetch(`${this.baseUrl}/games/${gameId}`);
      if (!response.ok) return null;
      const data = (await response.json()) as Record<string, unknown>;
      return data;
    } catch (error: unknown) {
      console.error('Error fetching game by id:', error);
      return null;
    }
  }

  async updateGameState(gameId: string, state: Record<string, unknown>): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/games/${gameId}/state`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ state }),
      });
      return response.ok;
    } catch (error: unknown) {
      console.error('Error updating game state:', error);
      return false;
    }
  }

  async enrollInTournament(tournamentId: string, playerName: string): Promise<Record<string, unknown> | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/players/register`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ alias: playerName }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Enroll failed: ${response.status} ${response.statusText}`, errorText);
        throw new Error(errorText);
      }

      const data = (await response.json()) as Record<string, unknown>;
      return data;
    } catch (error: unknown) {
      console.error('Error enrolling in tournament:', error);
      throw error;
    }
  }
}

export const api = new Api();
