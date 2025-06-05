import { Tournament, TournamentEntity, TournamentStatus, MatchStatus } from "../../domain/entities/Tournament.js";
import { TournamentRepository } from "../ports/TournamentRepository.js";
import { GameService } from "./GameService.js";
import { PlayerService } from "./PlayerService.js";
import { v4 as uuidv4 } from 'uuid';

export class TournamentService {
  constructor(
    private tournamentRepository: TournamentRepository,
    private gameService: GameService,
    private playerService: PlayerService
  ) {}

  async createTournament(name: string): Promise<Tournament> {
    const tournament = new TournamentEntity({ name });
    return this.tournamentRepository.create(tournament);
  }

  async getTournament(id: number): Promise<any | null> {
    const tournament = await this.tournamentRepository.findById(id);
    if (!tournament) {
      return null;
    }

    // 플레이어 ID를 플레이어 객체로 변환
    const players = await Promise.all(
      tournament.players.map(async (playerId: number) => {
        try {
          const player = await this.playerService.getPlayerById(playerId);
          return {
            id: player.id,
            alias: player.alias.getValue(),
            userId: player.userId
          };
        } catch (error) {
          return {
            id: playerId,
            alias: `Player ${playerId}`,
            userId: null
          };
        }
      })
    );

    // 매치 정보를 플레이어 객체와 게임 객체를 포함하도록 변환
    const matches = await Promise.all(
      tournament.matches.map(async (match) => {
        const matchPlayers = await Promise.all(
          match.playerIds.map(async (playerId: number) => {
            try {
              const player = await this.playerService.getPlayerById(playerId);
              return {
                id: player.id,
                alias: player.alias.getValue(),
                userId: player.userId
              };
            } catch (error) {
              return {
                id: playerId,
                alias: `Player ${playerId}`,
                userId: null
              };
            }
          })
        );

        let game = null;
        if (match.gameId) {
          try {
            game = await this.gameService.getGame(match.gameId);
          } catch (error) {
            console.warn(`Failed to load game ${match.gameId}:`, error);
          }
        }

        return {
          id: match.id,
          round: match.round,
          players: matchPlayers,
          status: match.status,
          winnerId: match.winnerId,
          nextMatchId: match.nextMatchId,
          game
        };
      })
    );

    // 다음 매치 정보 추가
    let nextMatch = null;
    if (tournament.status === 'ongoing') {
      const nextMatchData = tournament.getNextMatch();
      if (nextMatchData) {
        const nextMatchPlayers = await Promise.all(
          nextMatchData.playerIds.map(async (playerId: number) => {
            try {
              const player = await this.playerService.getPlayerById(playerId);
              return {
                id: player.id,
                alias: player.alias.getValue(),
                userId: player.userId
              };
            } catch (error) {
              return {
                id: playerId,
                alias: `Player ${playerId}`,
                userId: null
              };
            }
          })
        );

        nextMatch = {
          id: nextMatchData.id,
          round: nextMatchData.round,
          players: nextMatchPlayers,
          status: nextMatchData.status,
          winnerId: nextMatchData.winnerId,
          nextMatchId: nextMatchData.nextMatchId
        };
      }
    }

    return {
      id: tournament.id,
      name: tournament.name,
      status: tournament.status,
      players,
      matches,
      currentRound: tournament.currentRound,
      winnerId: tournament.winnerId,
      createdAt: tournament.createdAt,
      updatedAt: tournament.updatedAt,
      nextMatch
    };
  }

  async getAllTournaments(): Promise<Tournament[]> {
    return this.tournamentRepository.findAll();
  }

  async getTournamentsByStatus(status: string): Promise<Tournament[]> {
    return this.tournamentRepository.findByStatus(status);
  }

  async getTournamentsByPlayerId(playerId: number): Promise<Tournament[]> {
    return this.tournamentRepository.findByPlayerId(playerId);
  }

  async addPlayerToTournament(tournamentId: number, playerId: number): Promise<Tournament> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new Error(`Tournament is not in registration phase`);
    }

    if (tournament.players.includes(playerId)) {
      throw new Error(`Player already registered for this tournament`);
    }

    tournament.players.push(playerId);
    tournament.updatedAt = new Date();
    return this.tournamentRepository.update(tournament);
  }

  async removePlayerFromTournament(tournamentId: number, playerId: number): Promise<Tournament> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new Error(`Tournament is not in registration phase`);
    }

    const playerIndex = tournament.players.indexOf(playerId);
    if (playerIndex === -1) {
      throw new Error(`Player with id ${playerId} is not registered for this tournament`);
    }

    tournament.players.splice(playerIndex, 1);
    tournament.updatedAt = new Date();
    return this.tournamentRepository.update(tournament);
  }

  async startTournament(tournamentId: number): Promise<Tournament> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new Error(`Tournament is not in registration phase`);
    }

    if (tournament.players.length < 2) {
      throw new Error(`Tournament needs at least 2 players to start`);
    }

    if (!tournament.startTournament()) {
      throw new Error(`Failed to start tournament`);
    }

    return this.tournamentRepository.update(tournament);
  }



  async getCurrentRoundMatches(tournamentId: number): Promise<{ matches: any[], round: number, totalRounds: number, tournamentStatus: string }> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    const currentRoundMatches = tournament.getCurrentRoundMatches();
    const totalRounds = Math.max(...tournament.matches.map(m => m.round));

    const enrichedMatches = await Promise.all(currentRoundMatches.map(async (match) => {
      const players = await Promise.all(
        match.playerIds.map(async (playerId: number) => {
          try {
            const player = await this.playerService.getPlayerById(playerId);
            return {
              id: player.id,
              alias: player.alias.getValue(),
              userId: player.userId
            };
          } catch (error) {
            return {
              id: playerId,
              alias: `Player ${playerId}`,
              userId: null
            };
          }
        })
      );

      let game = null;
      if (match.gameId) {
        try {
          game = await this.gameService.getGame(match.gameId);
        } catch (error) {
          console.warn(`Failed to load game ${match.gameId}:`, error);
        }
      }

      return {
        id: match.id,
        round: match.round,
        players,
        status: match.status,
        winnerId: match.winnerId,
        nextMatchId: match.nextMatchId,
        game
      };
    }));

    return {
      matches: enrichedMatches,
      round: tournament.currentRound,
      totalRounds,
      tournamentStatus: tournament.status
    };
  }

  async createGameForMatch(tournamentId: number, matchId: string): Promise<{ tournament: Tournament; gameId: string }> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.ONGOING) {
      throw new Error(`Tournament is not ongoing`);
    }

    const match = tournament.matches.find(m => m.id === matchId);
    if (!match) {
      throw new Error(`Match with id ${matchId} not found in tournament`);
    }

    if (match.gameId) {
      throw new Error(`Match already has a game assigned`);
    }

    if (match.playerIds.length < 2) {
      throw new Error(`Match does not have enough players to create a game`);
    }

    if (match.status !== MatchStatus.READY) {
      throw new Error(`Match is not ready to start`);
    }

    const game = await this.gameService.createGame({
      id: uuidv4(),
      players: match.playerIds,
      type: 'tournament',
      status: 'waiting',
      matchId: matchId
    });

    match.gameId = game.id;
    match.status = MatchStatus.IN_PROGRESS;
    tournament.updatedAt = new Date();

    const updatedTournament = await this.tournamentRepository.update(tournament);

    return { tournament: updatedTournament, gameId: game.id };
  }

  async setMatchResult(tournamentId: number, matchId: string, winnerId: number): Promise<Tournament> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.ONGOING) {
      throw new Error(`Tournament is not ongoing`);
    }

    const match = tournament.matches.find(m => m.id === matchId);
    if (!match) {
      throw new Error(`Match with id ${matchId} not found in tournament`);
    }

    if (!match.playerIds.includes(winnerId)) {
      throw new Error(`Player with id ${winnerId} is not part of this match`);
    }

    if (match.gameId) {
      await this.gameService.endGame(match.gameId, winnerId);
    }

    if (!tournament.setMatchResult(matchId, winnerId)) {
      throw new Error(`Failed to set match result`);
    }

    const updatedTournament = await this.tournamentRepository.update(tournament);

    return updatedTournament;
  }

  async announceTournamentMatches(tournamentId: number): Promise<{
    currentMatches: any[],
    nextMatches: any[],
    round: number,
    totalRounds: number
  }> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.ONGOING) {
      throw new Error(`Tournament is not ongoing`);
    }

    return tournament.getMatchmakingAnnouncement();
  }

  async deleteTournament(id: number): Promise<boolean> {
    return this.tournamentRepository.delete(id);
  }
}
