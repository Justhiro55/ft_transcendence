export interface BlockRepository {
	isBlocked(blockerId: number, blockedId: number, jwt: string): Promise<boolean>;
}