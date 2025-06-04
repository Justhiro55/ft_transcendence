import { PrismaClient } from "../../generated/prisma/index.js";
import { User } from "../../domain/entities/User.js";

export interface UserRepository {
	create(user: User): Promise<User>;
	findById(id: number): Promise<User | null>;
	findByEmail(email: string): Promise<User | null>;
	update(user: User): Promise<User>;
	delete(id: number): Promise<void>;
	findAll(): Promise<User[]>;
}

export class PrismaUserRepository implements UserRepository {
	constructor(private prisma: PrismaClient) {}

	async create(user: User): Promise<User> {
		const result = await this.prisma.user.create({
			data: {
				email: user.email,
				passwordHash: user.passwordHash,
				isTwoFactorEnabled: user.isTwoFactorEnabled,
				twoFactorSecret: user.twoFactorSecret,
			},
		});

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

	async update(user: User): Promise<User> {
		if (!user.id) {
			throw new Error("User ID is required for update");
		}

		const result = await this.prisma.user.update({
			where: { id: user.id },
			data: {
				email: user.email,
				passwordHash: user.passwordHash,
				isTwoFactorEnabled: user.isTwoFactorEnabled,
				twoFactorSecret: user.twoFactorSecret,
			},
		});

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

	async delete(id: number): Promise<void> {
		await this.prisma.user.delete({
			where: { id },
		});
	}

	async findAll(): Promise<User[]> {
		const results = await this.prisma.user.findMany({
			orderBy: { createdAt: "desc" },
		});

		return results.map(
			(result) =>
				new User({
					id: result.id,
					email: result.email,
					passwordHash: result.passwordHash,
					isTwoFactorEnabled: result.isTwoFactorEnabled,
					twoFactorSecret: result.twoFactorSecret || undefined,
					createdAt: result.createdAt,
					updatedAt: result.updatedAt,
				})
		);
	}
}
