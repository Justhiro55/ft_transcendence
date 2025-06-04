import { Player } from '../../domain/entities/Player.js';
import { PlayerRepository } from '../ports/PlayerRepository.js';
import { Alias } from '../../domain/value-objects/Alias.js';

export class PlayerService {
  constructor(private playerRepository: PlayerRepository) {}

  async createPlayer(userId: number, alias: string): Promise<Player> {
    const aliasVO = new Alias(alias);

    const existingPlayer = await this.playerRepository.findByAlias(aliasVO);
    if (existingPlayer) {
      throw new Error('Player with this alias already exists');
    }

    const player = new Player({
      alias: aliasVO,
      userId
    });

    await this.playerRepository.save(player);
    return player;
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
      const existingPlayer = await this.playerRepository.findByAlias(newAlias);
      if (existingPlayer && existingPlayer.id !== id) {
        throw new Error('Player with this alias already exists');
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
}
