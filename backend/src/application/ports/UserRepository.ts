import { User } from "../../domain/entities/User.js";

export interface UserRepository {
	findById(id: number): Promise<User | null>;
	findByEmail(email: string): Promise<User | null>;
	save(user: User): Promise<void>;
	delete(id: number): Promise<void>;
	searchByEmailOrDisplayName(query: string, limit?: number, offset?: number): Promise<User[]>;
	findAll(limit?: number, offset?: number): Promise<User[]>;
}
