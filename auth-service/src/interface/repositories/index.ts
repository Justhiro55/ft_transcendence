import { PlayerRepository } from '../../application/ports/PlayerRepository';
import { SqlitePlayerRepository } from '../../infrastructure/repositories/SqlitePlayerRepository';

// Singleton pattern for repositories
let playerRepository: PlayerRepository;

export function getPlayerRepository(): PlayerRepository {
  if (!playerRepository) {
    playerRepository = new SqlitePlayerRepository();
  }
  return playerRepository;
}
