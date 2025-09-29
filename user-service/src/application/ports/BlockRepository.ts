import { Block } from '../../domain/entities/Block.js';

export interface BlockRepository {
	save(block: Block): Promise<Block>;
	findById(id: number): Promise<Block | null>;
	findByBlockerAndBlocked(blockerId: number, blockedId: number): Promise<Block | null>;
	findBlockedUsersByBlocker(blockerId: number): Promise<Block[]>;
	findBlockersByBlocked(blockedId: number): Promise<Block[]>;
	delete(blockerId: number, blockedId: number): Promise<void>;
	isBlocked(blockerId: number, blockedId: number): Promise<boolean>;
}