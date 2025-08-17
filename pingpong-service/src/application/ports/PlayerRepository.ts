import { Player } from '../../domain/entities/Player.js';
import { Alias } from '../../domain/value-objects/Alias.js';

export interface PlayerRepository {
	findById(id: number): Promise<Player | null>;
	findByAliasAndTournament(alias: Alias, tournamentId: number): Promise<Player | null>;
	findByTournamentId(tournamentId: number): Promise<Player[]>;
	findByUserId(userId: number): Promise<Player[]>;
	findAll(): Promise<Player[]>;
	save(player: Player): Promise<void>;
	delete(id: number): Promise<void>;
	isAliasAvailableInTournament(alias: string, tournamentId: number): Promise<boolean>;
}

