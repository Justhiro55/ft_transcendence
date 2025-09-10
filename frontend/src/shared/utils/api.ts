import { GameState } from '@features/game/types/index.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { ConnectGoogleAccountModel } from '@features/auth/components/GoogleLoginModal'
import { twoFAModal } from '@features/auth/components';

export class ApiError extends Error {
  constructor(
    public status: number,
    public message: string,
    public data?: any,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface Player {
  id: number;
  alias: string;
  status: string;
  createdAt: string;
}

interface User {
  id: number;
  email: string;
  displayName?: string;
  isTwoFactorEnabled?: boolean;
  isOnline?: boolean;
  lastSeen?: string;
  secret?: string;
}

interface UserWithProfile extends User {
  displayName?: string;
  avatar?: string;
}

interface AuthResponse {
  token?: string;
  user?: User;
  message? :string;
  sessionJwt?: string;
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
  state?: GameState;
}

// サービスごとのURL prefixを型で定義
export enum ServiceUrl {
  Auth = '/auth/api',
  Pingpong = '/pingpong/api',
  Livechat = '/livechat/api'
}

export class Api {
  private static instance: Api;
  private baseUrl: string;

  private constructor() {
    this.baseUrl = import.meta.env.VITE_API_URL || `https://localhost:${import.meta.env.VITE_BACKEND_PORT || 8000}`;
  }

  public static getInstance(): Api {
    if (!Api.instance) {
      Api.instance = new Api();
    }
    return Api.instance;
  }

  private cache = new Map<string, { data: any; timestamp: number }>();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * サービスごとのprefixを型安全に指定してAPIリクエストを送る
   * @param service サービスURL prefix（ServiceUrl型）またはnull
   * @param endpoint 例: '/users/login', '/tournaments'
   * @param options fetchのオプション
   */
  private async _request<T>(
    service: ServiceUrl | null,
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const method = options.method?.toUpperCase() || 'GET';
    // サービスprefixがnullや空ならendpointのみ、そうでなければprefix+endpoint
    const fullEndpoint = service ? `${service}${endpoint}` : endpoint;

    if (method === 'GET') {
      const cachedItem = this.cache.get(fullEndpoint);
      if (cachedItem && Date.now() - cachedItem.timestamp < this.CACHE_TTL) {
        return cachedItem.data as T;
      }
    }

    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
      this.cache.clear();
    }

    const headers: Record<string, string> = { ...(options.headers as Record<string, string>) };

    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }

    const token = UserStore.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${this.baseUrl}${fullEndpoint}`, {
        ...options,
        headers,
      });

      if (!response.ok) {
        if (response.status === 401) {
          return (await response.json()) as T;
        }
        if (response.status === 403 && UserStore.isAuthenticated()) {
          this.logout();
        }
        const errorData = (await response.json().catch(() => ({ message: response.statusText }))) as { message?: string };
        throw new ApiError(response.status, errorData.message || 'An unexpected error occurred', errorData);
      }

      if (response.status === 204) {
        return null as T;
      }

      const responseData = (await response.json()) as T;

      if (method === 'GET') {
        this.cache.set(fullEndpoint, { data: responseData, timestamp: Date.now() });
      }

      return responseData;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError(500, 'Network error or server is unreachable');
    }
  }

  connectWebsocket(path: string) {
    const token = UserStore.getToken();
    const uri = path + '?token=' + token;
    const headers: Record<string, string> = {};
    const ws = new WebSocket(uri);
    return ws;
  }

  async connectAccountWithGoogle(password: string, credential: string): Promise<AuthResponse> {
    const data = await this._request<AuthResponse>(ServiceUrl.Auth, '/users/connectAccountWithGoogle', {
      method: 'PUT',
      body: JSON.stringify({
        password,
        credential
      })
    });
    return data;
  }

  private async auth2FA(arg: {email?: string, credential?: string, sessionJwt: string}): Promise<AuthResponse> {
    let response: AuthResponse = {};
    const totpPrompt = new twoFAModal;
    do {
      try {
        let totpCode: string | null = null;
        await totpPrompt.TOTPPrompt().then((response: string) => {
          totpCode = response;
        }).catch(() => {
          totpCode = null;
        });
        console.log('await end');
        if (totpCode === null) {
          break;
        }
        response = await this._request<AuthResponse>(ServiceUrl.Auth, '/users/auth2FA', {
          method: 'POST',
          body: JSON.stringify({
            email: arg.email,
            credential: arg.credential,
            sessionJwt: arg.sessionJwt,
            TOTPCode: totpCode
          })
        });
      } catch (error) {
        console.log("2fa error: ", error);
      }
    } while (typeof response.token !== 'string')
    return response;
  }

  // TODO refactor
  async login(credential: {email: string, password: string} | string, LoginType: 'password' | 'google'): Promise<AuthResponse> {
    try {
      let data: AuthResponse;
      if (LoginType === 'password' && typeof credential === 'object') {
        data = await this._request<AuthResponse>(ServiceUrl.Auth, '/users/login', {
          method: 'POST',
          body: JSON.stringify(credential)
        });
      } else if (LoginType === 'google' && typeof credential === 'string') {
        try {
          data = await this._request<AuthResponse>(ServiceUrl.Auth, '/users/loginWithGoogle', {
            method: 'POST',
            body: JSON.stringify({ 'credential': credential }),
          });
          console.log(data);
        } catch (error: any) {
          if (error.status !== 409) {
            throw error;
          }
          let model = new ConnectGoogleAccountModel();
          let password = await model.ConfirmToConnect().catch(() => {
            throw 'cancel to connect';
          });
          data = await this.connectAccountWithGoogle(password, credential);
        }
      } else {
        throw new Error('unknown type');
      }

      console.log(data);
      if (data.message === "2FA authentication required") {
        if (typeof credential === 'object') {
          data = await this.auth2FA({email: credential.email, sessionJwt: data.sessionJwt as string});
        } else {
          data = await this.auth2FA({credential: credential, sessionJwt: data.sessionJwt as string});
        }
      }
      if (!data.token || !data.user) {
        throw new ApiError(400, 'Login response missing token or user data');
      }

      UserStore.login(data.token, {
        id: String(data.user?.id),
        email: data.user?.email,
        name: (data.user as UserWithProfile)?.displayName,
        displayName: (data.user as UserWithProfile)?.displayName,
        avatarUrl: (data.user as UserWithProfile)?.avatar,
      });

      return data;
    } catch (error) {
      console.error('Login error:', error);
      if (error instanceof ApiError) {
        throw new ApiError(error.status, error.message, error.data);
      }
      if (error === 'cancel to connect') {
        throw new Error('cancel to connect');
      }
      throw new Error('An unknown error occurred during login.');
    }
  }

  async register(email: string, password: string): Promise<{ userId?: number; message?: string }> {
    try {
      return await this._request<{ userId?: number; message?: string }>(
        ServiceUrl.Auth,
        '/users/register',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }
      );
    } catch (error: unknown) {
      console.error('Registration error:', error);
      if (error instanceof ApiError) {
        if (error.status === 409) {
          console.log('data:', error.data.error);
          if (error.data.error === 'already resisterd by Google-Signin') {
            throw new Error('This email address is already registerd by Google Signin. Please try login with Google Signin.');
          } else {
            throw new Error('Email address is already in use. Please try a different email.');
          }
        } else if (error.status === 400) {
          throw new Error('Invalid email or password format. Please check your input.');
        }
      }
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
      return await this._request<User>(
        ServiceUrl.Auth,
        '/users/profile'
      );
    } catch (error: unknown) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  }

  // Get user profile by ID (for viewing other users' profiles)
  async getUserProfileById(userId: string): Promise<UserWithProfile | null> {
    try {
      if (!UserStore.isAuthenticated()) {
        console.warn('Attempting to get user profile by id while not authenticated');
        return null;
      }
      return await this._request<User>(
        ServiceUrl.Auth,
        `/users/${userId}/profile`
      );
    } catch (error: unknown) {
      console.error('Error fetching user profile by id:', error);
      return null;
    }
  }

  async updateUserProfile(data: { email?: string; displayName?: string; avatar?: string; isTwoFactorEnabled?: boolean }): Promise<User | null> {
    try {
      if (!UserStore.isAuthenticated()) {
        console.warn('Attempting to update user profile while not authenticated');
        return null;
      }

      const responseData = await this._request<UserWithProfile>(
        ServiceUrl.Auth,
        '/users/profile',
        {
          method: 'PUT',
          body: JSON.stringify(data),
        }
      );

      UserStore.updateUserInfo({
        id: String(responseData.id),
        email: responseData.email,
        name: responseData.displayName,
        displayName: responseData.displayName,
        avatarUrl: responseData.avatar,
      });

      return responseData;
    } catch (error: unknown) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  }

  async getPlayerById(playerId: number): Promise<Player | null> {
    try {
      return await this._request<Player>(
        ServiceUrl.Pingpong,
        `/players/${playerId}`
      );
    } catch (error: unknown) {
      console.error(`Error fetching player by id ${playerId}:`, error);
      return null;
    }
  }

  async createPlayer(alias: string): Promise<Player | null> {
    try {
      return await this._request<Player>(
        ServiceUrl.Pingpong,
        '/players',
        {
          method: 'POST',
          body: JSON.stringify({ alias }),
        }
      );
    } catch (error: unknown) {
      console.error('Error creating player:', error);
      return null;
    }
  }

  async updatePlayer(id: number, data: Partial<Player>): Promise<Player | null> {
    try {
      return await this._request<Player>(
        ServiceUrl.Pingpong,
        `/players/${id}`,
        {
          method: 'PUT',
          body: JSON.stringify(data),
        }
      );
    } catch (error: unknown) {
      console.error(`Error updating player ${id}:`, error);
      return null;
    }
  }

  async deletePlayer(id: number): Promise<boolean> {
    try {
      await this._request<void>(
        ServiceUrl.Pingpong,
        `/players/${id}`,
        { method: 'DELETE' }
      );
      return true;
    } catch (error: unknown) {
      console.error(`Error deleting player ${id}:`, error);
      return false;
    }
  }

  async getAllTournaments(): Promise<Tournament[]> {
    try {
      return await this._request<Tournament[]>(
        ServiceUrl.Pingpong,
        '/tournaments'
      );
    } catch (error: unknown) {
      console.error('Error fetching all tournaments:', error);
      return [];
    }
  }

  async getTournamentById(id: number): Promise<Tournament | null> {
    try {
      return await this._request<Tournament>(
        ServiceUrl.Pingpong,
        `/tournaments/${id}`
      );
    } catch (error: unknown) {
      console.error(`Error fetching tournament by id ${id}:`, error);
      return null;
    }
  }

  async createTournament(name: string, ownerId: string): Promise<Tournament | null> {
    try {
      return await this._request<Tournament>(
        ServiceUrl.Pingpong,
        '/tournaments',
        {
          method: 'POST',
          body: JSON.stringify({ name, ownerId }),
        }
      );
    } catch (error: unknown) {
      console.error('Error creating tournament:', error);
      return null;
    }
  }

  async removePlayerFromTournament(tournamentId: number, playerId: number): Promise<boolean> {
    try {
      await this._request<void>(
        ServiceUrl.Pingpong,
        `/tournaments/${tournamentId}/players/${playerId}`,
        {
          method: 'DELETE',
        }
      );
      return true;
    } catch (error: unknown) {
      console.error(`Error removing player ${playerId} from tournament ${tournamentId}:`, error);
      return false;
    }
  }

  async startTournament(tournamentId: number): Promise<boolean> {
    try {
      await this._request<void>(
        ServiceUrl.Pingpong,
        `/tournaments/${tournamentId}/start`,
        {
          method: 'POST',
        }
      );
      return true;
    } catch (error: unknown) {
      console.error(`Error starting tournament ${tournamentId}:`, error);
      return false;
    }
  }

  async getTournamentPlayers(tournamentId: number): Promise<Player[]> {
    try {
      return await this._request<Player[]>(
        ServiceUrl.Pingpong,
        `/tournaments/${tournamentId}/players`
      );
    } catch (error: unknown) {
      console.error(`Error fetching players for tournament ${tournamentId}:`, error);
      return [];
    }
  }

  async deleteTournament(id: number): Promise<boolean> {
    try {
      await this._request<void>(
        ServiceUrl.Pingpong,
        `/tournaments/${id}`,
        { method: 'DELETE' }
      );
      return true;
    } catch (error: unknown) {
      console.error(`Error deleting tournament ${id}:`, error);
      return false;
    }
  }

  async getTournamentMatches(tournamentId: number): Promise<Record<string, unknown>[]> {
    try {
      return await this._request<Record<string, unknown>[]>(
        ServiceUrl.Pingpong,
        `/tournaments/${tournamentId}/matches`
      );
    } catch (error: unknown) {
      console.error(`Error fetching matches for tournament ${tournamentId}:`, error);
      return [];
    }
  }

  async createGameForMatch(tournamentId: number, matchId: string): Promise<Record<string, unknown> | null> {
    try {
      return await this._request<Record<string, unknown> | null>(
        ServiceUrl.Pingpong,
        `/tournaments/${tournamentId}/matches/${matchId}/game`,
        {
          method: 'POST',
        }
      );
    } catch (error: unknown) {
      console.error(`Error creating game for match ${matchId} in tournament ${tournamentId}:`, error);
      return null;
    }
  }

  async setMatchResult(tournamentId: number, matchId: string, winnerId: number): Promise<boolean> {
    try {
      await this._request<void>(
        ServiceUrl.Pingpong,
        `/tournaments/${tournamentId}/matches/${matchId}/result`,
        {
          method: 'POST',
          body: JSON.stringify({ winnerId }),
        }
      );
      return true;
    } catch (error: unknown) {
      console.error(`Error setting result for match ${matchId} in tournament ${tournamentId}:`, error);
      return false;
    }
  }

  async endGame(gameId: string, winnerId: number): Promise<boolean> {
    try {
      await this._request<void>(
        ServiceUrl.Pingpong,
        `/games/${gameId}/end`,
        {
          method: 'POST',
          body: JSON.stringify({ winnerId }),
        }
      );
      return true;
    } catch (error: unknown) {
      console.error(`Error ending game ${gameId}:`, error);
      return false;
    }
  }

  async getAllGames(): Promise<Game[]> {
    try {
      return await this._request<Game[]>(
        ServiceUrl.Pingpong,
        '/games'
      );
    } catch (error: unknown) {
      console.error('Error fetching all games:', error);
      return [];
    }
  }

  async createGame(player1Id: string, player2Id: string): Promise<Game | null> {
    try {
      return await this._request<Game>(
        ServiceUrl.Pingpong,
        '/games',
        {
          method: 'POST',
          body: JSON.stringify({ player1Id, player2Id }),
        }
      );
    } catch (error: unknown) {
      console.error('Error creating game:', error);
      return null;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this._request<void>(
        null,
        '/health'
      );
      return true;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  async getTournamentAnnouncement(tournamentId: number): Promise<Record<string, unknown>> {
    try {
      return await this._request<Record<string, unknown>>(
        ServiceUrl.Pingpong,
        `/tournaments/${tournamentId}/announce`
      );
    } catch (error: unknown) {
      console.error(`Error fetching announcement for tournament ${tournamentId}:`, error);
      return {};
    }
  }

  async getTournamentCurrentRound(tournamentId: number): Promise<Record<string, unknown>[]> {
    try {
      return await this._request<Record<string, unknown>[]>(
        ServiceUrl.Pingpong,
        `/tournaments/${tournamentId}/current-round`
      );
    } catch (error: unknown) {
      console.error(`Error fetching current round for tournament ${tournamentId}:`, error);
      return [];
    }
  }

  async startGame(gameId: string): Promise<boolean> {
    try {
      await this._request<void>(
        ServiceUrl.Pingpong,
        `/games/${gameId}/start`,
        { method: 'POST' }
      );
      return true;
    } catch (error: unknown) {
      console.error(`Error starting game ${gameId}:`, error);
      return false;
    }
  }

  async getGameById(gameId: string): Promise<Game | null> {
    try {
      return await this._request<Game>(
        ServiceUrl.Pingpong,
        `/games/${gameId}`
      );
    } catch (error: unknown) {
      console.error(`Error fetching game by id ${gameId}:`, error);
      return null;
    }
  }

  async updateGameState(gameId: string, state: GameState): Promise<boolean> {
    try {
      await this._request<void>(
        ServiceUrl.Pingpong,
        `/games/${gameId}/state`,
        {
          method: 'PUT',
          body: JSON.stringify({ state }),
        }
      );
      return true;
    } catch (error: unknown) {
      console.error(`Error updating game state for game ${gameId}:`, error);
      return false;
    }
  }

  async enrollInTournament(tournamentId: string, playerName: string): Promise<Record<string, unknown> | null> {
    try {
      return await this._request<Record<string, unknown>>(
        ServiceUrl.Pingpong,
        `/tournaments/${tournamentId}/players/register`,
        {
          method: 'POST',
          body: JSON.stringify({ alias: playerName }),
        }
      );
    } catch (error: unknown) {
      console.error(`Error enrolling in tournament ${tournamentId}:`, error);
      return null;
    }
  }

  async searchUsers(query: string, limit = 50, offset = 0): Promise<{ success: boolean; users: User[] }> {
    try {
      const users = await this._request<User[]>(ServiceUrl.Auth, `/users/search?q=${encodeURIComponent(query)}`);
      return { success: true, users };
    } catch (error: unknown) {
      console.error('Error searching users:', error);
      return { success: false, users: [] };
    }
  }

  async getAllUsers(limit = 50, offset = 0): Promise<{ success: boolean; users: User[] }> {
    try {
      const users = await this._request<User[]>(ServiceUrl.Auth, `/users?limit=${limit}&offset=${offset}`);
      return { success: true, users };
    } catch (error: unknown) {
      console.error('Error fetching all users:', error);
      return { success: false, users: [] };
    }
  }

  async getUserById(userId: number): Promise<User | null> {
    try {
      return await this._request<User>(ServiceUrl.Auth, `/users/${userId}/profile`);
    } catch (error: unknown) {
      console.error(`Error fetching user by id ${userId}:`, error);
      return null;
    }
  }

  // Block functionality methods
  async blockUser(blockedId: number): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this._request<{ success: boolean; block?: any; error?: string }>(
        ServiceUrl.Auth,
        '/chat/block',
        {
          method: 'POST',
          body: JSON.stringify({ blockedId }),
        }
      );
      return { success: result.success, error: result.error };
    } catch (error: unknown) {
      console.error(`Error blocking user ${blockedId}:`, error);
      return { success: false, error: 'Failed to block user' };
    }
  }

  async unblockUser(blockedId: number): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this._request<{ success: boolean; error?: string }>(
        ServiceUrl.Auth,
        '/chat/unblock',
        {
          method: 'POST',
          body: JSON.stringify({ blockedId }),
        }
      );
      return { success: result.success, error: result.error };
    } catch (error: unknown) {
      console.error(`Error unblocking user ${blockedId}:`, error);
      return { success: false, error: 'Failed to unblock user' };
    }
  }

  async checkMultipleBlockStatus(targetUserIds: number[]): Promise<{
    success: boolean;
    blockStatuses?: { userId: number; isBlocked: boolean }[];
    error?: string
  }> {
    try {
      const result = await this._request<{
        success: boolean;
        blockStatuses?: { userId: number; isBlocked: boolean }[];
        error?: string
      }>(
        ServiceUrl.Auth,
        '/chat/check-multiple',
        {
          method: 'POST',
          body: JSON.stringify({ targetUserIds }),
        }
      );
      return result;
    } catch (error: unknown) {
      console.error(`Error checking multiple block status:`, error);
      return { success: false, error: 'Failed to check block status' };
    }
  }

  async isUserBlocked(blockerId: number, blockedId: number): Promise<{
    success: boolean;
    isBlocked: boolean;
    error?: string
  }> {
    try {
      const result = await this._request<{ success: boolean; isBlocked: boolean; error?: string }>(
        ServiceUrl.Auth,
        `/chat/is-blocked?blockerId=${blockerId}&blockedId=${blockedId}`
      );
      return result;
    } catch (error: unknown) {
      console.error(`Error checking if user ${blockedId} is blocked by ${blockerId}:`, error);
      return { success: false, isBlocked: false, error: 'Failed to check block status' };
    }
  }

  async getBlockedUsers(): Promise<{ success: boolean; blockedUsers?: any[]; error?: string }> {
    try {
      const result = await this._request<{ success: boolean; blockedUsers?: any[]; error?: string }>(
        ServiceUrl.Auth,
        '/chat/blocked'
      );
      return result;
    } catch (error: unknown) {
      console.error(`Error getting blocked users:`, error);
      return { success: false, error: 'Failed to get blocked users' };
    }
  }

  // Friend functionality methods
  async addFriend(friendId: number): Promise<{ success: boolean; error?: string }> {
    try {
      console.log(`[API] addFriend called for friendId: ${friendId}`);
      const requestBody = { friendId };
      console.log(`[API] Request body:`, requestBody);

      const result = await this._request<{ success: boolean; error?: string }>(
        ServiceUrl.Auth,
        '/friends',
        {
          method: 'POST',
          body: JSON.stringify(requestBody),
        }
      );

      console.log(`[API] addFriend response for friendId ${friendId}:`, result);
      return { success: result.success, error: result.error };
    } catch (error: unknown) {
      console.error(`[API] Error adding friend ${friendId}:`, error);
      console.error(`[API] Error details:`, {
        name: error instanceof Error ? error.name : 'Unknown',
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : 'No stack trace'
      });

      if (error instanceof ApiError) {
        console.error(`[API] ApiError details - status: ${error.status}, message: ${error.message}, data:`, error.data);
        return { success: false, error: error.message };
      }

      return { success: false, error: 'Failed to add friend' };
    }
  }

  async removeFriend(friendId: number): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this._request<{ success: boolean; error?: string }>(
        ServiceUrl.Auth,
        `/friends/${friendId}`,
        {
          method: 'DELETE',
        }
      );
      return { success: result.success, error: result.error };
    } catch (error: unknown) {
      console.error(`Error removing friend ${friendId}:`, error);
      return { success: false, error: 'Failed to remove friend' };
    }
  }

  async getFriends(): Promise<{ success: boolean; friends?: any[]; error?: string }> {
    try {
      const result = await this._request<{ success: boolean; friends?: any[]; error?: string }>(
        ServiceUrl.Auth,
        '/friends'
      );
      return result;
    } catch (error: unknown) {
      console.error(`Error getting friends:`, error);
      return { success: false, error: 'Failed to get friends' };
    }
  }

  // Online status methods
  async updateOnlineStatus(isOnline: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this._request<{ message: string; isOnline: boolean }>(
        ServiceUrl.Auth,
        '/users/me/online-status',
        {
          method: 'PUT',
          body: JSON.stringify({ isOnline }),
        }
      );
      return { success: true };
    } catch (error: unknown) {
      console.error(`Error updating online status to ${isOnline}:`, error);
      return { success: false, error: 'Failed to update online status' };
    }
  }

  async getOnlineUsers(): Promise<{ success: boolean; users?: User[]; error?: string }> {
    try {
      console.log('[API] Fetching online users from:', `${this.baseUrl}${ServiceUrl.Auth}/users/online`);
      const users = await this._request<User[]>(
        ServiceUrl.Auth,
        '/users/online'
      );
      console.log('[API] Online users response:', users);
      return { success: true, users };
    } catch (error: unknown) {
      console.error('[API] Error getting online users:', error);
      return { success: false, error: 'Failed to get online users' };
    }
  }

  async sendHeartbeat(): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this._request<{ message: string; timestamp: string }>(
        ServiceUrl.Auth,
        '/users/me/heartbeat',
        {
          method: 'POST',
        }
      );
      return { success: true };
    } catch (error: unknown) {
      console.error('Error sending heartbeat:', error);
      return { success: false, error: 'Failed to send heartbeat' };
    }
  }

  async get(endpoint: string): Promise<any> {
    if (endpoint.startsWith('/api/stats/')) {
      return await this._request<any>(ServiceUrl.Pingpong, endpoint.replace('/api', ''));
    }
    return await this._request<any>(null, endpoint);
  }
}

export const api: Api = Api.getInstance();
