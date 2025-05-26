export enum TournamentStatus {
  REGISTRATION = 'registration',
  ONGOING = 'ongoing',
  FINISHED = 'finished',
}

export interface TournamentMatch {
  id: string;
  gameId?: string;
  round: number;
  playerIds: string[];
  winnerId?: string;
  nextMatchId?: string;
}

export interface Tournament {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  status: TournamentStatus;
  players: string[];
  matches: TournamentMatch[];
  currentRound: number;
  winnerId?: string;

  startTournament(): boolean;
  setMatchResult(matchId: string, winnerId: string): boolean;
}

export interface TournamentCreateOptions {
  name: string;
}

export class TournamentEntity implements Tournament {
  public id: string;
  public name: string;
  public createdAt: Date;
  public updatedAt: Date;
  public status: TournamentStatus;
  public players: string[];
  public matches: TournamentMatch[];
  public currentRound: number;
  public winnerId?: string;

  constructor(options: TournamentCreateOptions) {
    this.id = crypto.randomUUID();
    this.name = options.name;
    this.createdAt = new Date();
    this.updatedAt = new Date();
    this.status = TournamentStatus.REGISTRATION;
    this.players = [];
    this.matches = [];
    this.currentRound = 0;
  }

  public addPlayer(playerId: string): boolean {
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

  public removePlayer(playerId: string): boolean {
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

  public setMatchResult(matchId: string, winnerId: string): boolean {
    const matchIndex = this.matches.findIndex(match => match.id === matchId);
    if (matchIndex === -1) {
      return false;
    }

    const match = this.matches[matchIndex];
    if (!match.playerIds.includes(winnerId)) {
      return false;
    }

    match.winnerId = winnerId;
    this.updatedAt = new Date();

    if (match.nextMatchId) {
      const nextMatch = this.matches.find(m => m.id === match.nextMatchId);
      if (nextMatch) {
        nextMatch.playerIds.push(winnerId);
      }
    }

    const currentRoundMatches = this.matches.filter(m => m.round === this.currentRound);
    const allMatchesFinished = currentRoundMatches.every(m => m.winnerId !== undefined);

    if (allMatchesFinished) {
      if (currentRoundMatches.length === 1) {
        this.status = TournamentStatus.FINISHED;
        this.winnerId = winnerId;
      } else {
        this.currentRound += 1;
      }
    }

    return true;
  }

  private generateMatches(): void {
    this.shufflePlayers();

    const numPlayers = this.players.length;
    const totalRounds = Math.ceil(Math.log2(numPlayers));

    let matchId = 0;
    let matchesByRound: TournamentMatch[][] = Array(totalRounds).fill(0).map(() => []);

    matchesByRound[totalRounds - 1].push({
      id: String(matchId++),
      round: totalRounds,
      playerIds: [],
      nextMatchId: undefined
    });

    for (let round = totalRounds - 1; round > 0; round--) {
      const nextRoundMatches = matchesByRound[round];

      for (const nextMatch of nextRoundMatches) {
        for (let i = 0; i < 2; i++) {
          const match: TournamentMatch = {
            id: String(matchId++),
            round: round,
            playerIds: [],
            nextMatchId: nextMatch.id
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
  }

  private shufflePlayers(): void {
    for (let i = this.players.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.players[i], this.players[j]] = [this.players[j], this.players[i]];
    }
  }
}
