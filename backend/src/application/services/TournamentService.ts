import { Tournament, TournamentEntity, TournamentStatus } from "../../domain/entities/Tournament.js";
import { TournamentRepository } from "../ports/TournamentRepository.js";
import { GameService } from "./GameService.js";
import { v4 as uuidv4 } from 'uuid';

export class TournamentService {
  constructor(
    private tournamentRepository: TournamentRepository,
    private gameService: GameService
  ) {}

  async createTournament(name: string): Promise<Tournament> {
    const tournament = new TournamentEntity({ name });
    return this.tournamentRepository.create(tournament);
  }

  async getTournament(id: string): Promise<Tournament | null> {
    return this.tournamentRepository.findById(id);
  }

  async getAllTournaments(): Promise<Tournament[]> {
    return this.tournamentRepository.findAll();
  }

  async getTournamentsByStatus(status: string): Promise<Tournament[]> {
    return this.tournamentRepository.findByStatus(status);
  }

  async getTournamentsByPlayerId(playerId: string): Promise<Tournament[]> {
    return this.tournamentRepository.findByPlayerId(playerId);
  }

  async addPlayerToTournament(tournamentId: string, playerId: string): Promise<Tournament> {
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

  async removePlayerFromTournament(tournamentId: string, playerId: string): Promise<Tournament> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new Error(`Tournament is not in registration phase`);
    }

    const playerIndex = tournament.players.indexOf(playerId);
    if (playerIndex === -1) {
      throw new Error(`Player not registered for this tournament`);
    }

    tournament.players.splice(playerIndex, 1);
    tournament.updatedAt = new Date();
    return this.tournamentRepository.update(tournament);
  }

  async startTournament(tournamentId: string): Promise<Tournament> {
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

    // Start the tournament - this will generate the match structure
    if (!tournament.startTournament()) {
      throw new Error(`Failed to start tournament`);
    }

    return this.tournamentRepository.update(tournament);
  }

  async createGameForMatch(tournamentId: string, matchId: string): Promise<Tournament> {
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

    // Create a new game for this match
    const game = await this.gameService.createGame({
      id: uuidv4(),
      players: match.playerIds,
      type: 'tournament',
      status: 'waiting',
      matchId: matchId
    });

    // Assign the game to the match
    match.gameId = game.id;
    tournament.updatedAt = new Date();

    return this.tournamentRepository.update(tournament);
  }

  async setMatchResult(tournamentId: string, matchId: string, winnerId: string): Promise<Tournament> {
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

    // If there's a game associated with this match, end it
    if (match.gameId) {
      await this.gameService.endGame(match.gameId, winnerId);
    }

    // Set the winner in the tournament match
    if (!tournament.setMatchResult(matchId, winnerId)) {
      throw new Error(`Failed to set match result`);
    }

    return this.tournamentRepository.update(tournament);
  }

  async getCurrentRoundMatches(tournamentId: string): Promise<{ matches: any[], round: number } | null> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.ONGOING) {
      return null;
    }

    const currentRoundMatches = tournament.matches.filter(
      match => match.round === tournament.currentRound
    );

    return {
      matches: currentRoundMatches,
      round: tournament.currentRound
    };
  }

  async deleteTournament(id: string): Promise<boolean> {
    return this.tournamentRepository.delete(id);
  }
}
