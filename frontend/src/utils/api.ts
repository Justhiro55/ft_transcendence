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

export class Api {
  private baseUrl: string;

  constructor() {
    this.baseUrl = import.meta.env.VITE_API_URL || `https://localhost:${import.meta.env.VITE_BACKEND_PORT || 3000}/api`;
  }

  private getAuthHeaders(includeContentType: boolean = true): Record<string, string> {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {};

    if (includeContentType) {
      headers['Content-Type'] = 'application/json';
    }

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
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
      return null;
    }
  }

  async register(email: string, password: string): Promise<AuthResponse | null> {
    try {
      const response = await fetch(`${this.baseUrl}/users/register`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
      return null;
    }
  }

  async getUserProfile(): Promise<User | null> {
    try {
      const response = await fetch(`${this.baseUrl}/users/profile`, {
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
      return null;
    }
  }

  async updateUserProfile(data: Partial<User>): Promise<User | null> {
    try {
      const response = await fetch(`${this.baseUrl}/users/profile`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
      return null;
    }
  }

  async getUserPlayers(): Promise<Player[]> {
    throw new Error('User players are deprecated. Players are now tournament-specific.');
  }



  async getAllPlayers(): Promise<Player[]> {
    throw new Error('Direct player listing is deprecated. Use getTournamentPlayers instead.');
  }

  async getPlayerById(playerId: number): Promise<Player | null> {
    try {
      const response = await fetch(`${this.baseUrl}/players/${playerId}`);
      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return await response.json();
    } catch {
      return null;
    }
  }

  async createPlayer(): Promise<Player | null> {
    throw new Error('Direct player creation is deprecated. Use registerPlayerForTournament instead.');
  }

  async updatePlayer(id: number, data: Partial<Player>): Promise<Player | null> {
    try {
      const response = await fetch(`${this.baseUrl}/players/${id}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
      return null;
    }
  }

  async deletePlayer(id: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/players/${id}`, {
        method: 'DELETE',
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return true;
    } catch {
      return false;
    }
  }

  async getAllTournaments(): Promise<Tournament[]> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments`);
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return await response.json();
    } catch {
      return [];
    }
  }

  async getTournamentById(id: number): Promise<Tournament | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${id}`, {
        headers: this.getAuthOnlyHeaders(),
      });
      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return await response.json();
    } catch {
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

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
      return null;
    }
  }

  async registerPlayerForTournament(tournamentId: number, alias: string, userId?: string): Promise<Player | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/players/register`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ alias, userId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to register player');
      }

      return await response.json();
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to register player for tournament');
    }
  }

  async removePlayerFromTournament(tournamentId: number, playerId: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/players`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ playerId: playerId.toString() }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return true;
    } catch {
      return false;
    }
  }

  async startTournament(tournamentId: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/start`, {
        method: 'POST',
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return true;
    } catch {
      return false;
    }
  }

  async getTournamentPlayers(tournamentId: number): Promise<Player[]> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/players`);
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return await response.json();
    } catch {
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
    } catch {
      return false;
    }
  }

  async getTournamentMatches(tournamentId: number, tournament?: Tournament): Promise<Record<string, unknown>[]> {
    try {
      const tournamentData = tournament || await this.getTournamentById(tournamentId);
      if (!tournamentData || !tournamentData.matches) {
        return [];
      }

      return tournamentData.matches;
    } catch {
      return [];
    }
  }

  async createGameForMatch(tournamentId: number, matchId: string): Promise<Record<string, unknown> | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/matches/${matchId}/game`, {
        method: 'POST',
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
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

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return true;
    } catch {
      return false;
    }
  }

  async endGame(gameId: string, winnerId: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/games/${gameId}/end`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ winnerId }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return true;
    } catch {
      return false;
    }
  }

  async getAllGames(): Promise<Game[]> {
    try {
      const response = await fetch(`${this.baseUrl}/games`, {
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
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

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
      return null;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      return response.ok;
    } catch {
      return false;
    }
  }

  async getTournamentAnnouncement(tournamentId: number): Promise<Record<string, unknown>> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/announce`, {
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
      return null;
    }
  }

  async getTournamentCurrentRound(tournamentId: number): Promise<Record<string, unknown>[]> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/current-round`, {
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        if (response.status === 404) {
          return [];
        }
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
      return [];
    }
  }

  async createGameForTournamentMatch(tournamentId: number, matchId: string): Promise<Record<string, unknown> | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tournaments/${tournamentId}/matches/${matchId}/game`, {
        method: 'POST',
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Create game API error:', response.status, errorText);
        throw new Error(`HTTP error! Status: ${response.status}, Message: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('createGameForTournamentMatch error:', error);
      throw error;
    }
  }

  async startGame(gameId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/games/${gameId}/start`, {
        method: 'POST',
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return true;
    } catch {
      return false;
    }
  }

  async getGameById(gameId: string): Promise<Record<string, unknown> | null> {
    try {
      const response = await fetch(`${this.baseUrl}/games/${gameId}`, {
        headers: this.getAuthOnlyHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch {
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

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return true;
    } catch {
      return false;
    }
  }
}

export const api = new Api();
