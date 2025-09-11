import { Friendship } from '../../domain/entities/Friendship.js';

export interface FriendshipRepository {
  save(friendship: Friendship): Promise<Friendship>;
  findById(id: number): Promise<Friendship | null>;
  findByRequesterAndReceiver(requesterId: number, receiverId: number): Promise<Friendship | null>;
  findAcceptedFriendsByUserId(userId: number): Promise<Friendship[]>;
  delete(id: number): Promise<void>;
  deleteByRequesterAndReceiver(requesterId: number, receiverId: number): Promise<void>;
}