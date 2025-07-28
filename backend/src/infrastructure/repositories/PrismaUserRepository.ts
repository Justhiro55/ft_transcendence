import { PrismaClient } from "../../generated/prisma/index.js";
import { User } from "../../domain/entities/User.js";
import { UserRepository } from "../../application/ports/UserRepository.js";

export class PrismaUserRepository implements UserRepository {
	constructor(private prisma: PrismaClient) {}

	async findById(id: number): Promise<User | null> {
		const result = await this.prisma.user.findUnique({
			where: { id },
		});

		if (!result) return null;

		return new User({
			id: result.id,
			email: result.email,
			passwordHash: result.passwordHash,
			isTwoFactorEnabled: result.isTwoFactorEnabled,
			twoFactorSecret: result.twoFactorSecret || undefined,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
		});
	}

	async findByEmail(email: string): Promise<User | null> {
		const result = await this.prisma.user.findUnique({
			where: { email },
		});

		if (!result) return null;

		return new User({
			id: result.id,
			email: result.email,
			passwordHash: result.passwordHash,
			isTwoFactorEnabled: result.isTwoFactorEnabled,
			twoFactorSecret: result.twoFactorSecret || undefined,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
		});
	}

	async save(user: User): Promise<void> {
		if (user.id) {
			await this.prisma.user.update({
				where: { id: user.id },
				data: {
					email: user.email,
					passwordHash: user.passwordHash,
					isTwoFactorEnabled: user.isTwoFactorEnabled,
					twoFactorSecret: user.twoFactorSecret,
				},
			});
		} else {
			const result = await this.prisma.user.create({
				data: {
					email: user.email,
					passwordHash: user.passwordHash,
					isTwoFactorEnabled: user.isTwoFactorEnabled,
					twoFactorSecret: user.twoFactorSecret,
				},
			});
			(user as any).props.id = result.id;
		}
	}

	async delete(id: number): Promise<void> {
		await this.prisma.user.delete({
			where: { id },
		});
	}

	async searchByEmailOrDisplayName(query: string, limit = 50, offset = 0): Promise<User[]> {
		const results = await this.prisma.user.findMany({
			where: {
				email: {
					contains: query
				}
			},
			take: limit,
			skip: offset,
			orderBy: {
				email: 'asc'
			}
		});

		return results.map(result => new User({
			id: result.id,
			email: result.email,
			passwordHash: result.passwordHash,
			isTwoFactorEnabled: result.isTwoFactorEnabled,
			twoFactorSecret: result.twoFactorSecret || undefined,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
		}));
	}

	async findAll(limit = 50, offset = 0): Promise<User[]> {
		const results = await this.prisma.user.findMany({
			take: limit,
			skip: offset,
			orderBy: {
				email: 'asc'
			}
		});

		return results.map(result => new User({
			id: result.id,
			email: result.email,
			passwordHash: result.passwordHash,
			isTwoFactorEnabled: result.isTwoFactorEnabled,
			twoFactorSecret: result.twoFactorSecret || undefined,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
		}));
	}
}
