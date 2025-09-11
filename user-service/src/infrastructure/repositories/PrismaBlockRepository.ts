import { PrismaClient } from '../../generated/prisma/index.js';
import { Block } from '../../domain/entities/Block.js';
import { BlockRepository } from '../../application/ports/BlockRepository.js';

export class PrismaBlockRepository implements BlockRepository {
	constructor(private prisma: PrismaClient) {}

	async save(block: Block): Promise<Block> {
		const data = {
			blockerId: block.blockerId,
			blockedId: block.blockedId
		};

		const savedBlock = block.id
			? await this.prisma.block.update({
					where: { id: block.id },
					data
			  })
			: await this.prisma.block.create({ data });

		return new Block({
			id: savedBlock.id,
			blockerId: savedBlock.blockerId,
			blockedId: savedBlock.blockedId,
			createdAt: savedBlock.createdAt
		});
	}

	async findById(id: number): Promise<Block | null> {
		const block = await this.prisma.block.findUnique({
			where: { id }
		});

		if (!block) return null;

		return new Block({
			id: block.id,
			blockerId: block.blockerId,
			blockedId: block.blockedId,
			createdAt: block.createdAt
		});
	}

	async findByBlockerAndBlocked(blockerId: number, blockedId: number): Promise<Block | null> {
		const block = await this.prisma.block.findUnique({
			where: {
				blockerId_blockedId: {
					blockerId,
					blockedId
				}
			}
		});

		if (!block) return null;

		return new Block({
			id: block.id,
			blockerId: block.blockerId,
			blockedId: block.blockedId,
			createdAt: block.createdAt
		});
	}

	async findBlockedUsersByBlocker(blockerId: number): Promise<Block[]> {
		const blocks = await this.prisma.block.findMany({
			where: { blockerId }
		});

		return blocks.map(
			block =>
				new Block({
					id: block.id,
					blockerId: block.blockerId,
					blockedId: block.blockedId,
					createdAt: block.createdAt
				})
		);
	}

	async findBlockersByBlocked(blockedId: number): Promise<Block[]> {
		const blocks = await this.prisma.block.findMany({
			where: { blockedId }
		});

		return blocks.map(
			block =>
				new Block({
					id: block.id,
					blockerId: block.blockerId,
					blockedId: block.blockedId,
					createdAt: block.createdAt
				})
		);
	}

	async delete(blockerId: number, blockedId: number): Promise<void> {
		await this.prisma.block.delete({
			where: {
				blockerId_blockedId: {
					blockerId,
					blockedId
				}
			}
		});
	}

	async isBlocked(blockerId: number, blockedId: number): Promise<boolean> {
		const block = await this.prisma.block.findUnique({
			where: {
				blockerId_blockedId: {
					blockerId,
					blockedId
				}
			}
		});

		return block !== null;
	}
}