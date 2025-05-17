import { PlayerRepository } from '../../application/ports/PlayerRepository.js';
import { SqlitePlayerRepository } from '../../infrastructure/repositories/SqlitePlayerRepository.js';

let playerRepository: PlayerRepository;

export function getPlayerRepository(): PlayerRepository {
  if (!playerRepository) {
    playerRepository = new SqlitePlayerRepository();
  }
  return playerRepository;
}
