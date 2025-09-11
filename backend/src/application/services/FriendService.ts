import { Friendship } from '../../domain/entities/Friendship.js';
import { FriendshipRepository } from '../ports/FriendshipRepository.js';
import { UserRepository } from '../ports/UserRepository.js';
import { BlockRepository } from '../ports/BlockRepository.js';

export interface SendFriendRequestInput {
  requesterId: number;
  receiverId: number;
}

export interface SendFriendRequestOutput {
  success: boolean;
  friendship?: Friendship;
  error?: string;
}

export interface AcceptFriendRequestInput {
  requestId: number;
  userId: number;
}

export interface AcceptFriendRequestOutput {
  success: boolean;
  friendship?: Friendship;
  error?: string;
}

export interface DeclineFriendRequestInput {
  requestId: number;
  userId: number;
}

export interface DeclineFriendRequestOutput {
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

export interface GetFriendRequestsInput {
  userId: number;
}

export interface GetFriendRequestsOutput {
  success: boolean;
  requests?: any[];
  error?: string;
}

export class FriendService {
  constructor(
    private friendshipRepository: FriendshipRepository,
    private userRepository: UserRepository,
    private blockRepository: BlockRepository
  ) {}

  async sendFriendRequest(input: SendFriendRequestInput): Promise<SendFriendRequestOutput> {
    try {
      // Check if users exist
      const requester = await this.userRepository.findById(input.requesterId);
      const receiver = await this.userRepository.findById(input.receiverId);

      if (!requester || !receiver) {
        return { success: false, error: 'User not found' };
      }

      // Can't send friend request to yourself
      if (input.requesterId === input.receiverId) {
        return { success: false, error: 'Cannot send friend request to yourself' };
      }

      // Check if either user has blocked the other
      const isRequesterBlocked = await this.blockRepository.isBlocked(input.receiverId, input.requesterId);
      const isReceiverBlocked = await this.blockRepository.isBlocked(input.requesterId, input.receiverId);

      if (isRequesterBlocked || isReceiverBlocked) {
        return { success: false, error: 'Cannot send friend request to blocked user' };
      }

      // Check if friendship already exists
      const existingFriendship = await this.friendshipRepository.findByRequesterAndReceiver(
        input.requesterId,
        input.receiverId
      );
      const reverseFriendship = await this.friendshipRepository.findByRequesterAndReceiver(
        input.receiverId,
        input.requesterId
      );

      if (existingFriendship || reverseFriendship) {
        return { success: false, error: 'Friend request already exists or users are already friends' };
      }

      // Create friendship request
      const friendship = new Friendship({
        requesterId: input.requesterId,
        receiverId: input.receiverId,
        status: 'pending'
      });

      const savedFriendship = await this.friendshipRepository.save(friendship);
      return { success: true, friendship: savedFriendship };

    } catch (error) {
      return { success: false, error: `Failed to send friend request: ${error}` };
    }
  }

  async acceptFriendRequest(input: AcceptFriendRequestInput): Promise<AcceptFriendRequestOutput> {
    try {
      const friendship = await this.friendshipRepository.findById(input.requestId);

      if (!friendship) {
        return { success: false, error: 'Friend request not found' };
      }

      // Check if user is the receiver
      if (friendship.receiverId !== input.userId) {
        return { success: false, error: 'Not authorized to accept this request' };
      }

      // Check if request is still pending
      if (!friendship.isPending()) {
        return { success: false, error: 'Friend request is no longer pending' };
      }

      friendship.accept();
      const updatedFriendship = await this.friendshipRepository.save(friendship);

      return { success: true, friendship: updatedFriendship };

    } catch (error) {
      return { success: false, error: `Failed to accept friend request: ${error}` };
    }
  }

  async declineFriendRequest(input: DeclineFriendRequestInput): Promise<DeclineFriendRequestOutput> {
    try {
      const friendship = await this.friendshipRepository.findById(input.requestId);

      if (!friendship) {
        return { success: false, error: 'Friend request not found' };
      }

      // Check if user is the receiver
      if (friendship.receiverId !== input.userId) {
        return { success: false, error: 'Not authorized to decline this request' };
      }

      // Check if request is still pending
      if (!friendship.isPending()) {
        return { success: false, error: 'Friend request is no longer pending' };
      }

      // Delete the request instead of marking as declined
      await this.friendshipRepository.delete(friendship.id!);

      return { success: true };

    } catch (error) {
      return { success: false, error: `Failed to decline friend request: ${error}` };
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
      const friendships = await this.friendshipRepository.findFriendsByUserId(input.userId);
      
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

  async getFriendRequests(input: GetFriendRequestsInput): Promise<GetFriendRequestsOutput> {
    try {
      const friendships = await this.friendshipRepository.findPendingRequestsByUserId(input.userId);

      const requests = await Promise.all(
        friendships.map(async (friendship) => {
          const requester = await this.userRepository.findById(friendship.requesterId);
          return requester ? {
            id: friendship.id,
            requester: {
              id: requester.id,
              email: requester.email,
              displayName: (requester as any).displayName,
              avatar: (requester as any).avatar
            },
            createdAt: friendship.createdAt
          } : null;
        })
      );

      return {
        success: true,
        requests: requests.filter(request => request !== null)
      };

    } catch (error) {
      return { success: false, error: `Failed to get friend requests: ${error}` };
    }
  }
}