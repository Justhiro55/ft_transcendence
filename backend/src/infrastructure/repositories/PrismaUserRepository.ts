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
      isRegisterdPassword: result.isRegisteredPassword,
      isConnectedWithGoogle: result.isRegisteredPassword,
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
      isRegisterdPassword: result.isRegisteredPassword,
      isConnectedWithGoogle: result.isConnectedWithGoogle,

		});
	}

  async isExistByEmail(email: string): Promise<boolean> {
    const result = await this.prisma.user.findUnique({
			where: { email },
		});

    if (result) {
      return true;
    } else {
      return false;
    }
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
					isRegisteredPassword: user.isRegisterdPassword,
					isConnectedWithGoogle: user.isConnectedWithGoogle,
				},
			});
		} else {
			const result = await this.prisma.user.create({
				data: {
					email: user.email,
					passwordHash: user.passwordHash,
					isTwoFactorEnabled: user.isTwoFactorEnabled,
					twoFactorSecret: user.twoFactorSecret,
					isRegisteredPassword: user.isRegisterdPassword,
					isConnectedWithGoogle: user.isConnectedWithGoogle,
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
}
