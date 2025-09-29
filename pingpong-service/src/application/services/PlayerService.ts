import { Player } from '../../domain/entities/Player.js';
import { PlayerRepository } from '../ports/PlayerRepository.js';
import { Alias } from '../../domain/value-objects/Alias.js';

export class PlayerService {
  constructor(private playerRepository: PlayerRepository) {}

  async createPlayer(userId: number, alias: string): Promise<Player> {
    throw new Error('Direct player creation is deprecated. Players should be created per tournament using createPlayerForTournament method.');
  }

  async createPlayerForTournament(alias: string, tournamentId: number, userId?: number): Promise<Player> {
    const aliasVO = new Alias(alias);

    // Check if user already has a player in this tournament
    if (userId) {
      const existingPlayers = await this.playerRepository.findByUserId(userId);
      const hasPlayerInTournament = existingPlayers.some(p => p.tournamentId === tournamentId);
      if (hasPlayerInTournament) {
        throw new Error(`User already has a player registered in this tournament`);
      }
    }

    const isAvailable = await this.isAliasAvailableInTournament(alias, tournamentId);
    if (!isAvailable) {
      throw new Error(`Alias "${alias}" is already taken in this tournament`);
    }

    const player = new Player({
      alias: aliasVO,
      tournamentId,
      userId
    });

    await this.playerRepository.save(player);
    return player;
  }

  async isAliasAvailableInTournament(alias: string, tournamentId: number): Promise<boolean> {
    return this.playerRepository.isAliasAvailableInTournament(alias, tournamentId);
  }

  async getPlayersByTournament(tournamentId: number): Promise<Player[]> {
    return this.playerRepository.findByTournamentId(tournamentId);
  }

  async getPlayerById(id: number): Promise<Player> {
    const player = await this.playerRepository.findById(id);
    if (!player) {
      throw new Error('Player not found');
    }
    return player;
  }

  async getPlayersByUserId(userId: number): Promise<Player[]> {
    return this.playerRepository.findByUserId(userId);
  }

  async getAllPlayers(): Promise<Player[]> {
    return this.playerRepository.findAll();
  }

  async updatePlayer(id: number, userId: number, updates: { alias?: string }): Promise<Player> {
    const player = await this.getPlayerById(id);

    if (player.userId !== userId) {
      throw new Error('Access denied: You can only update your own players');
    }

    if (updates.alias) {
      const newAlias = new Alias(updates.alias);
      const existingPlayer = await this.playerRepository.findByAliasAndTournament(newAlias, player.tournamentId);
      if (existingPlayer && existingPlayer.id !== id) {
        throw new Error('Player with this alias already exists in this tournament');
      }
      player.alias = newAlias;
    }

    await this.playerRepository.save(player);
    return player;
  }

  async deletePlayer(id: number, userId: number): Promise<void> {
    const player = await this.getPlayerById(id);

    if (player.userId !== userId) {
      throw new Error('Access denied: You can only delete your own players');
    }

    await this.playerRepository.delete(id);
  }

  async deletePlayerFromTournament(playerId: number): Promise<void> {
    const player = await this.getPlayerById(playerId);
    await this.playerRepository.delete(playerId);
  }
}
