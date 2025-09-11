import { Friendship } from '../../domain/entities/Friendship.js';
import { FriendshipRepository } from '../ports/FriendshipRepository.js';
import { UserRepository } from '../ports/UserRepository.js';
import { BlockRepository } from '../ports/BlockRepository.js';

export interface AddFriendInput {
  userId: number;
  friendId: number;
}

export interface AddFriendOutput {
  success: boolean;
  error?: string;
}

export interface RemoveFriendInput {
  userId: number;
  friendId: number;
}

export interface RemoveFriendOutput {
  success: boolean;
  error?: string;
}

export interface GetFriendsInput {
  userId: number;
}

export interface GetFriendsOutput {
  success: boolean;
  friends?: any[];
  error?: string;
}


export class FriendService {
  constructor(
    private friendshipRepository: FriendshipRepository,
    private userRepository: UserRepository,
    private blockRepository: BlockRepository
  ) {}

  async addFriend(input: AddFriendInput): Promise<AddFriendOutput> {
    try {
      console.log(`[FriendService] addFriend called - userId: ${input.userId}, friendId: ${input.friendId}`);
      
      // Check if users exist
      const user = await this.userRepository.findById(input.userId);
      const friend = await this.userRepository.findById(input.friendId);
      
      console.log(`[FriendService] User lookup results - user: ${user ? `${user.id}(${user.email})` : 'null'}, friend: ${friend ? `${friend.id}(${friend.email})` : 'null'}`);

      if (!user || !friend) {
        console.log(`[FriendService] User not found - user exists: ${!!user}, friend exists: ${!!friend}`);
        return { success: false, error: 'User not found' };
      }

      // Can't add yourself as friend
      if (input.userId === input.friendId) {
        console.log(`[FriendService] Cannot add self as friend - userId: ${input.userId}`);
        return { success: false, error: 'Cannot add yourself as friend' };
      }

      // Check if either user has blocked the other
      const isUserBlocked = await this.blockRepository.isBlocked(input.friendId, input.userId);
      const isFriendBlocked = await this.blockRepository.isBlocked(input.userId, input.friendId);

      console.log(`[FriendService] Block check - isUserBlocked: ${isUserBlocked}, isFriendBlocked: ${isFriendBlocked}`);

      if (isUserBlocked || isFriendBlocked) {
        console.log(`[FriendService] Blocked user detected`);
        return { success: false, error: 'Cannot add blocked user as friend' };
      }

      // Check if friendship already exists in both directions
      const forwardFriendship = await this.friendshipRepository.findByRequesterAndReceiver(
        input.userId,
        input.friendId
      );
      const reverseFriendship = await this.friendshipRepository.findByRequesterAndReceiver(
        input.friendId,
        input.userId
      );

      console.log(`[FriendService] Friendship check - forwardFriendship: ${forwardFriendship ? 'exists' : 'null'}, reverseFriendship: ${reverseFriendship ? 'exists' : 'null'}`);
      
      if (forwardFriendship) {
        console.log(`[FriendService] Forward friendship found:`, {
          id: forwardFriendship.id,
          requesterId: forwardFriendship.requesterId,
          receiverId: forwardFriendship.receiverId,
          status: forwardFriendship.status
        });
      }
      
      if (reverseFriendship) {
        console.log(`[FriendService] Reverse friendship found:`, {
          id: reverseFriendship.id,
          requesterId: reverseFriendship.requesterId,
          receiverId: reverseFriendship.receiverId,
          status: reverseFriendship.status
        });
      }
      
      // Handle existing friendships
      if (forwardFriendship && reverseFriendship) {
        console.log(`[FriendService] Both directions already exist - userId: ${input.userId}, friendId: ${input.friendId}`);
        return { success: false, error: 'Users are already friends' };
      } else if (forwardFriendship && !reverseFriendship) {
        console.log(`[FriendService] Creating missing reverse friendship`);
        const newReverseFriendship = new Friendship({
          requesterId: input.friendId,
          receiverId: input.userId,
          status: 'accepted'
        });
        await this.friendshipRepository.save(newReverseFriendship);
        console.log(`[FriendService] Reverse friendship created successfully`);
        return { success: true };
      } else if (!forwardFriendship && reverseFriendship) {
        console.log(`[FriendService] Creating missing forward friendship`);
        const newForwardFriendship = new Friendship({
          requesterId: input.userId,
          receiverId: input.friendId,
          status: 'accepted'
        });
        await this.friendshipRepository.save(newForwardFriendship);
        console.log(`[FriendService] Forward friendship created successfully`);
        return { success: true };
      }

      // Create bidirectional friendship (accepted status)
      const friendship1 = new Friendship({
        requesterId: input.userId,
        receiverId: input.friendId,
        status: 'accepted'
      });

      const friendship2 = new Friendship({
        requesterId: input.friendId,
        receiverId: input.userId,
        status: 'accepted'
      });

      console.log(`[FriendService] Creating bidirectional friendship:`, {
        friendship1: { requesterId: friendship1.requesterId, receiverId: friendship1.receiverId, status: friendship1.status },
        friendship2: { requesterId: friendship2.requesterId, receiverId: friendship2.receiverId, status: friendship2.status }
      });

      await this.friendshipRepository.save(friendship1);
      await this.friendshipRepository.save(friendship2);
      
      console.log(`[FriendService] Bidirectional friendship saved successfully - userId: ${input.userId}, friendId: ${input.friendId}`);
      
      return { success: true };

    } catch (error) {
      console.error(`[FriendService] Error in addFriend:`, error);
      return { success: false, error: `Failed to add friend: ${error}` };
    }
  }


  async removeFriend(input: RemoveFriendInput): Promise<RemoveFriendOutput> {
    try {
      // Delete friendship in both directions
      await this.friendshipRepository.deleteByRequesterAndReceiver(input.userId, input.friendId);

      return { success: true };

    } catch (error) {
      return { success: false, error: `Failed to remove friend: ${error}` };
    }
  }

  async getFriends(input: GetFriendsInput): Promise<GetFriendsOutput> {
    try {
      // Only get accepted friendships
      const friendships = await this.friendshipRepository.findAcceptedFriendsByUserId(input.userId);
      
      // Extract unique friend IDs to prevent duplicates and exclude current user
      const uniqueFriendIds = new Set<number>();
      friendships.forEach((friendship) => {
        const friendId = friendship.requesterId === input.userId
          ? friendship.receiverId
          : friendship.requesterId;
        
        // Exclude current user from friends list
        if (friendId !== input.userId) {
          uniqueFriendIds.add(friendId);
        }
      });
      
      const friends = await Promise.all(
        Array.from(uniqueFriendIds).map(async (friendId) => {
          const friend = await this.userRepository.findById(friendId);
          return friend ? {
            id: friend.id,
            email: friend.email,
            displayName: (friend as any).displayName,
            avatar: (friend as any).avatar,
            isOnline: (friend as any).isOnline,
            lastSeen: (friend as any).lastSeen
          } : null;
        })
      );

      return {
        success: true,
        friends: friends.filter(friend => friend !== null)
      };

    } catch (error) {
      return { success: false, error: `Failed to get friends: ${error}` };
    }
  }

}