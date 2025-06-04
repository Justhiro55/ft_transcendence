import { Player } from '../../domain/entities/Player.js';
import { Alias } from '../../domain/value-objects/Alias.js';

export interface PlayerRepository {
	findById(id: number): Promise<Player | null>;
	findByAlias(alias: Alias): Promise<Player | null>;
	findByUserId(userId: number): Promise<Player[]>;
	findAll(): Promise<Player[]>;
	save(player: Player): Promise<void>;
	delete(id: number): Promise<void>;
}

