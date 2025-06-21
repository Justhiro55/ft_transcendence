export interface Player {
  id: number;
  alias: string;
  userId?: string;
}

export interface Tournament {
  id: number;
  name: string;
  status: 'waiting' | 'in_progress' | 'completed';
  players: Player[];
  maxPlayers: number;
  currentRound?: number;
  matches?: TournamentMatch[];
}

export interface TournamentMatch {
  id: string;
  player1Id: number;
  player2Id: number;
  player1Name: string;
  player2Name: string;
  status: 'pending' | 'in_progress' | 'completed';
  winnerId?: number;
  gameId?: string;
}

export interface AnnouncementData {
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
}
