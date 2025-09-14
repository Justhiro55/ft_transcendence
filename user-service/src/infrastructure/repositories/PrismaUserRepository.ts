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
			displayName: result.displayName || undefined,
			avatar: result.avatar || undefined,
			isOnline: result.isOnline,
			lastSeen: result.lastSeen || undefined,
			isTwoFactorEnabled: result.isTwoFactorEnabled,
			twoFactorSecret: result.twoFactorSecret || undefined,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
      isRegisteredPassword: result.isRegisteredPassword,
      isConnectedWithGoogle: result.isConnectedWithGoogle,
      sessionId: result.sessionId,
      sessionExpire: result.sessionExpire,
      retryAfter: result.retryAfter || undefined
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
			displayName: result.displayName || undefined,
			avatar: result.avatar || undefined,
			isOnline: result.isOnline,
			lastSeen: result.lastSeen || undefined,
			isTwoFactorEnabled: result.isTwoFactorEnabled,
			twoFactorSecret: result.twoFactorSecret || undefined,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
			isRegisteredPassword: result.isRegisteredPassword,
			isConnectedWithGoogle: result.isConnectedWithGoogle,
      sessionId: result.sessionId,
      sessionExpire: result.sessionExpire,
      retryAfter: result.retryAfter || undefined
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
					displayName: user.displayName,
					avatar: user.avatar,
					isOnline: user.isOnline,
					lastSeen: user.lastSeen,
					isTwoFactorEnabled: user.isTwoFactorEnabled,
					twoFactorSecret: user.twoFactorSecret,
					isRegisteredPassword: user.isRegisteredPassword,
					isConnectedWithGoogle: user.isConnectedWithGoogle,
          sessionId: user.sessionId,
          sessionExpire: user.sessionExpire,
          retryAfter: user.retryAfter
				},
			});
		} else {
			const result = await this.prisma.user.create({
				data: {
					email: user.email,
					passwordHash: user.passwordHash,
					displayName: user.displayName,
					avatar: user.avatar,
					isOnline: user.isOnline || false,
					lastSeen: user.lastSeen,
					isTwoFactorEnabled: user.isTwoFactorEnabled,
					twoFactorSecret: user.twoFactorSecret,
					isRegisteredPassword: user.isRegisteredPassword,
					isConnectedWithGoogle: user.isConnectedWithGoogle,
          sessionId: user.sessionId,
          sessionExpire: user.sessionExpire,
          retryAfter: user.retryAfter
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

	async updateOnlineStatus(id: number, isOnline: boolean): Promise<void> {
		await this.prisma.user.update({
			where: { id },
			data: {
				isOnline,
				lastSeen: isOnline ? null : new Date(),
			},
		});
	}

	async findAllUsers(limit: number = 50, offset: number = 0, excludeUserId?: number): Promise<User[]> {
		const whereClause = excludeUserId ? { id: { not: excludeUserId } } : {};
		
		const results = await this.prisma.user.findMany({
			where: whereClause,
			select: {
				id: true,
				email: true,
				passwordHash: true,
				displayName: true,
				avatar: true,
				isOnline: true,
				lastSeen: true,
				isTwoFactorEnabled: true,
				twoFactorSecret: true,
				isRegisteredPassword: true,
				isConnectedWithGoogle: true,
				createdAt: true,
				updatedAt: true,
			},
			take: limit,
			skip: offset,
			orderBy: {
				createdAt: 'desc'
			}
		});

		return results.map(result => new User({
			id: result.id,
			email: result.email,
			passwordHash: result.passwordHash,
			displayName: result.displayName || undefined,
			avatar: result.avatar || undefined,
			isOnline: result.isOnline,
			lastSeen: result.lastSeen || undefined,
			isTwoFactorEnabled: result.isTwoFactorEnabled,
			twoFactorSecret: result.twoFactorSecret || undefined,
			isRegisteredPassword: result.isRegisteredPassword ?? true,
			isConnectedWithGoogle: result.isConnectedWithGoogle ?? false,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
		}));
	}

	async searchUsers(query: string, excludeUserId?: number): Promise<User[]> {
		const whereClause: any = {
			OR: [
				{ email: { contains: query } },
				{ displayName: { contains: query } },
			],
		};

		if (excludeUserId) {
			whereClause.id = { not: excludeUserId };
		}

		const results = await this.prisma.user.findMany({
			where: whereClause,
			select: {
				id: true,
				email: true,
				passwordHash: true,
				displayName: true,
				avatar: true,
				isOnline: true,
				lastSeen: true,
				isTwoFactorEnabled: true,
				twoFactorSecret: true,
				isRegisteredPassword: true,
				isConnectedWithGoogle: true,
				createdAt: true,
				updatedAt: true,
			},
			take: 20, // Limit results
			orderBy: {
				isOnline: 'desc'
			}
		});

		return results.map(result => new User({
			id: result.id,
			email: result.email,
			passwordHash: result.passwordHash,
			displayName: result.displayName || undefined,
			avatar: result.avatar || undefined,
			isOnline: result.isOnline,
			lastSeen: result.lastSeen || undefined,
			isTwoFactorEnabled: result.isTwoFactorEnabled,
			twoFactorSecret: result.twoFactorSecret || undefined,
			isRegisteredPassword: result.isRegisteredPassword ?? true,
			isConnectedWithGoogle: result.isConnectedWithGoogle ?? false,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
		}));
	}

	async findOnlineUsers(excludeUserId?: number): Promise<User[]> {
		// オンライン判定: isOnline=true かつ lastSeen が5分以内（またはnull）
		const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
		
		const whereClause: any = {
			AND: [
				{ isOnline: true },
				{
					OR: [
						{ lastSeen: null }, // 現在アクティブ（ハートビート中）
						{ lastSeen: { gte: fiveMinutesAgo } } // 5分以内にアクティビティあり
					]
				}
			]
		};

		if (excludeUserId) {
			whereClause.AND.push({ id: { not: excludeUserId } });
		}

		const results = await this.prisma.user.findMany({
			where: whereClause,
			select: {
				id: true,
				email: true,
				passwordHash: true,
				displayName: true,
				avatar: true,
				isOnline: true,
				lastSeen: true,
				isTwoFactorEnabled: true,
				twoFactorSecret: true,
				isRegisteredPassword: true,
				isConnectedWithGoogle: true,
				createdAt: true,
				updatedAt: true,
			},
			take: 50, // Limit results
			orderBy: {
				lastSeen: 'desc'
			}
		});

		return results.map(result => new User({
			id: result.id,
			email: result.email,
			passwordHash: result.passwordHash,
			displayName: result.displayName || undefined,
			avatar: result.avatar || undefined,
			isOnline: result.isOnline,
			lastSeen: result.lastSeen || undefined,
			isTwoFactorEnabled: result.isTwoFactorEnabled,
			twoFactorSecret: result.twoFactorSecret || undefined,
			isRegisteredPassword: result.isRegisteredPassword ?? true,
			isConnectedWithGoogle: result.isConnectedWithGoogle ?? false,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
		}));
	}

  async findByDisplayName(displayName: string): Promise<User | null> {
    const result = await this.prisma.user.findFirst({
      where: { displayName },
    });
    if (!result) return null;
    return new User({
      id: result.id,
      email: result.email,
      passwordHash: result.passwordHash,
      displayName: result.displayName || undefined,
      avatar: result.avatar || undefined,
      isOnline: result.isOnline,
      lastSeen: result.lastSeen || undefined,
      isTwoFactorEnabled: result.isTwoFactorEnabled,
      twoFactorSecret: result.twoFactorSecret || undefined,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      isRegisteredPassword: result.isRegisteredPassword,
      isConnectedWithGoogle: result.isConnectedWithGoogle,
      sessionId: result.sessionId,
      sessionExpire: result.sessionExpire,
      retryAfter: result.retryAfter || undefined
    });
  }
}
