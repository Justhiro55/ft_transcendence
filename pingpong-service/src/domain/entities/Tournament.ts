import { v4 as uuidv4 } from 'uuid';

export enum TournamentStatus {
  REGISTRATION = 'registration',
  ONGOING = 'ongoing',
  COMPLETED = 'completed'
}

export interface TournamentMatch {
  id: string;
  gameId?: string;
  round: number;
  playerIds: number[];
  winnerId?: number;
  nextMatchId?: string;
  status: MatchStatus;
  scheduledTime?: Date;
}

export enum MatchStatus {
  PENDING = 'pending',
  READY = 'ready',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed'
}

export interface Tournament {
  id: number;
  name: string;
  ownerId?: number;
  createdAt: Date;
  updatedAt: Date;
  status: TournamentStatus;
  players: number[];
  matches: TournamentMatch[];
  currentRound: number;
  winnerId?: number;

  startTournament(): boolean;
  setMatchResult(matchId: string, winnerId: number): boolean;
  getNextMatch(): TournamentMatch | null;
  getCurrentRoundMatches(): TournamentMatch[];
  getPendingMatches(): TournamentMatch[];
  getMatchmakingAnnouncement(): { currentMatches: TournamentMatch[], nextMatches: TournamentMatch[], round: number, totalRounds: number };
  registerPlayerWithAlias(alias: string, userId?: number): Promise<number>;
  isAliasAvailable(alias: string): boolean;
}

export interface TournamentCreateOptions {
  name: string;
}

export class TournamentEntity implements Tournament {
  public id: number;
  public name: string;
  public ownerId?: number;
  public createdAt: Date;
  public updatedAt: Date;
  public status: TournamentStatus;
  public players: number[];
  public matches: TournamentMatch[];
  public currentRound: number;
  public winnerId?: number;

  constructor(data: {
    id?: number;
    name: string;
    ownerId?: number;
    createdAt?: Date;
    updatedAt?: Date;
    status?: TournamentStatus;
    players?: number[];
    matches?: TournamentMatch[];
    currentRound?: number;
    winnerId?: number;
  }) {
    this.id = data.id || 0;
    this.name = data.name;
    this.ownerId = data.ownerId;
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
    this.status = data.status || TournamentStatus.REGISTRATION;
    this.players = data.players || [];
    this.matches = data.matches || [];
    this.currentRound = data.currentRound || 1;
    this.winnerId = data.winnerId;
  }

  public addPlayer(playerId: number): boolean {
    if (this.status !== TournamentStatus.REGISTRATION) {
      return false;
    }

    if (this.players.includes(playerId)) {
      return false;
    }

    this.players.push(playerId);
    this.updatedAt = new Date();
    return true;
  }

  public removePlayer(playerId: number): boolean {
    if (this.status !== TournamentStatus.REGISTRATION) {
      return false;
    }

    const index = this.players.indexOf(playerId);
    if (index === -1) {
      return false;
    }

    this.players.splice(index, 1);
    this.updatedAt = new Date();
    return true;
  }

  public startTournament(): boolean {
    if (this.status !== TournamentStatus.REGISTRATION || this.players.length < 2) {
      return false;
    }

    this.status = TournamentStatus.ONGOING;
    this.currentRound = 1;
    this.generateMatches();
    this.updatedAt = new Date();
    return true;
  }

  public setMatchResult(matchId: string, winnerId: number): boolean {
    const matchIndex = this.matches.findIndex(match => match.id === matchId);
    if (matchIndex === -1) {
      return false;
    }

    const match = this.matches[matchIndex];
    if (!match.playerIds.includes(winnerId)) {
      return false;
    }

    match.winnerId = winnerId;
    match.status = MatchStatus.COMPLETED;
    this.updatedAt = new Date();

    if (match.nextMatchId) {
      const nextMatch = this.matches.find(m => m.id === match.nextMatchId);
      if (nextMatch) {
        nextMatch.playerIds.push(winnerId);
        if (nextMatch.playerIds.length === 2) {
          nextMatch.status = MatchStatus.READY;
        }
      }
    }

    const currentRoundMatches = this.matches.filter(m => m.round === this.currentRound);
    const allMatchesFinished = currentRoundMatches.every(m => m.winnerId !== undefined);

    if (allMatchesFinished) {
      if (currentRoundMatches.length === 1) {
        this.status = TournamentStatus.COMPLETED;
        this.winnerId = winnerId;
      } else {
        this.currentRound += 1;
        this.prepareNextRoundMatches();
      }
    }

    return true;
  }

  public getNextMatch(): TournamentMatch | null {
    if (this.status !== TournamentStatus.ONGOING) {
      return null;
    }

    const readyMatches = this.matches.filter(
      match => match.round === this.currentRound &&
      match.status === MatchStatus.READY &&
      match.playerIds.length === 2 &&
      !match.winnerId
    );

    if (readyMatches.length === 0) {
      return null;
    }

    return readyMatches[0];
  }

  public getCurrentRoundMatches(): TournamentMatch[] {
    return this.matches.filter(match => match.round === this.currentRound);
  }

  public getPendingMatches(): TournamentMatch[] {
    return this.matches.filter(match =>
      match.status !== MatchStatus.COMPLETED &&
      match.playerIds.length === 2
    );
  }

  public getMatchmakingAnnouncement(): { currentMatches: TournamentMatch[], nextMatches: TournamentMatch[], round: number, totalRounds: number } {
    if (this.status !== TournamentStatus.ONGOING) {
      return {
        currentMatches: [],
        nextMatches: [],
        round: this.currentRound,
        totalRounds: Math.max(...this.matches.map(m => m.round), 0)
      };
    }

    const currentRoundMatches = this.getCurrentRoundMatches();
    const inProgressMatches = currentRoundMatches.filter(m => m.status === MatchStatus.IN_PROGRESS);
    const readyMatches = currentRoundMatches.filter(m => m.status === MatchStatus.READY);
    const totalRounds = Math.max(...this.matches.map(m => m.round), 0);

    let nextMatches: TournamentMatch[] = [];
    if (inProgressMatches.length === 0) {
      const nextMatch = this.getNextMatch();
      nextMatches = nextMatch ? [nextMatch] : [];
    }

    return {
      currentMatches: inProgressMatches,
      nextMatches: nextMatches,
      round: this.currentRound,
      totalRounds
    };
  }

  private prepareNextRoundMatches(): void {
    const nextRoundMatches = this.matches.filter(match => match.round === this.currentRound);
    for (const match of nextRoundMatches) {
      if (match.playerIds.length === 2) {
        match.status = MatchStatus.READY;
      } else {
        match.status = MatchStatus.PENDING;
      }
    }
  }

  private generateMatches(): void {
    this.shufflePlayers();

    const numPlayers = this.players.length;
    const totalRounds = Math.ceil(Math.log2(numPlayers));

    let matchesByRound: TournamentMatch[][] = Array(totalRounds).fill(0).map(() => []);

    matchesByRound[totalRounds - 1].push({
      id: uuidv4(),
      round: totalRounds,
      playerIds: [],
      nextMatchId: undefined,
      status: MatchStatus.PENDING
    });

    for (let round = totalRounds - 1; round > 0; round--) {
      const nextRoundMatches = matchesByRound[round];

      for (const nextMatch of nextRoundMatches) {
        for (let i = 0; i < 2; i++) {
          const match: TournamentMatch = {
            id: uuidv4(),
            round: round,
            playerIds: [],
            nextMatchId: nextMatch.id,
            status: MatchStatus.PENDING
          };
          matchesByRound[round - 1].push(match);
        }
      }
    }

    const firstRoundMatches = matchesByRound[0];
    for (let i = 0; i < numPlayers; i++) {
      const matchIndex = Math.floor(i / 2);
      if (matchIndex < firstRoundMatches.length) {
        firstRoundMatches[matchIndex].playerIds.push(this.players[i]);
      }
    }

    this.matches = matchesByRound.flat();

    for (const match of this.matches) {
      if (match.round === 1 && match.playerIds.length === 2) {
        match.status = MatchStatus.READY;
      }
    }
  }

  private shufflePlayers(): void {
    for (let i = this.players.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.players[i], this.players[j]] = [this.players[j], this.players[i]];
    }
  }

  public registerPlayerWithAlias(alias: string, userId?: number): Promise<number> {
    throw new Error("This method should be implemented at service level");
  }

  public isAliasAvailable(alias: string): boolean {
    throw new Error("This method should be implemented at service level");
  }
}
