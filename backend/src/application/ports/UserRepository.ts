import { User } from "../../domain/entities/User.js";

export interface UserRepository {
	findById(id: number): Promise<User | null>;
	findByEmail(email: string): Promise<User | null>;
  isExistByEmail(email: string): Promise<boolean>;
	save(user: User): Promise<void>;
	delete(id: number): Promise<void>;
	updateOnlineStatus(id: number, isOnline: boolean): Promise<void>;
	findAllUsers(limit?: number, offset?: number, excludeUserId?: number): Promise<User[]>;
	searchUsers(query: string, excludeUserId?: number): Promise<User[]>;
	findAll(limit?: number, offset?: number, excludeUserId?: number): Promise<User[]>;
	searchByEmailOrDisplayName(query: string, limit?: number, offset?: number, excludeUserId?: number): Promise<User[]>;
}
