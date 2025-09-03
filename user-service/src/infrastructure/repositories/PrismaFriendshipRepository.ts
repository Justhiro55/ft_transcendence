import { PrismaClient } from '../../generated/prisma/index.js';
import { Friendship } from '../../domain/entities/Friendship.js';
import { FriendshipRepository } from '../../application/ports/FriendshipRepository.js';

export class PrismaFriendshipRepository implements FriendshipRepository {
  constructor(private prisma: PrismaClient) {}

  async save(friendship: Friendship): Promise<Friendship> {
    const data = {
      requesterId: friendship.requesterId,
      receiverId: friendship.receiverId,
      status: friendship.status,
    };

    if (friendship.id) {
      const updated = await this.prisma.friendship.update({
        where: { id: friendship.id },
        data,
      });
      return this.toDomain(updated);
    } else {
      const created = await this.prisma.friendship.create({
        data,
      });
      return this.toDomain(created);
    }
  }

  async findById(id: number): Promise<Friendship | null> {
    const friendship = await this.prisma.friendship.findUnique({
      where: { id },
    });

    return friendship ? this.toDomain(friendship) : null;
  }

  async findByRequesterAndReceiver(requesterId: number, receiverId: number): Promise<Friendship | null> {
    const friendship = await this.prisma.friendship.findUnique({
      where: {
        requesterId_receiverId: {
          requesterId,
          receiverId,
        },
      },
    });

    return friendship ? this.toDomain(friendship) : null;
  }

  async findFriendsByUserId(userId: number): Promise<Friendship[]> {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        OR: [
          { requesterId: userId, status: 'accepted' },
          { receiverId: userId, status: 'accepted' },
        ],
      },
    });

    return friendships.map((friendship: any) => this.toDomain(friendship));
  }

  async findPendingRequestsByUserId(userId: number): Promise<Friendship[]> {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        receiverId: userId,
        status: 'pending',
      },
    });

    return friendships.map((friendship: any) => this.toDomain(friendship));
  }

  async findSentRequestsByUserId(userId: number): Promise<Friendship[]> {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        requesterId: userId,
        status: 'pending',
      },
    });

    return friendships.map((friendship: any) => this.toDomain(friendship));
  }

  async delete(id: number): Promise<void> {
    await this.prisma.friendship.delete({
      where: { id },
    });
  }

  async deleteByRequesterAndReceiver(requesterId: number, receiverId: number): Promise<void> {
    await this.prisma.friendship.deleteMany({
      where: {
        OR: [
          { requesterId, receiverId },
          { requesterId: receiverId, receiverId: requesterId },
        ],
      },
    });
  }

  private toDomain(friendship: any): Friendship {
    return new Friendship({
      id: friendship.id,
      requesterId: friendship.requesterId,
      receiverId: friendship.receiverId,
      status: friendship.status,
      createdAt: friendship.createdAt,
      updatedAt: friendship.updatedAt,
    });
  }
}