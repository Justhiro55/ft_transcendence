import { Message } from "../../domain/entities/Message.js";
import { GameInvite } from "../../domain/entities/GameInvite.js";
import { MessageRepository } from "../ports/MessageRepository.js";
import { GameInviteRepository } from "../ports/GameInviteRepository.js";
import { UserRepository } from "../ports/UserRepository.js";
import { BlockRepository } from "../ports/BlockRepository.js";
import { TournamentRepository } from "../ports/TournamentRepository.js";
import { MessageSanitizer } from "../../infrastructure/utils/sanitizer.js";
import { v4 as uuidv4 } from "uuid";

export interface SendMessageInput {
  senderId: number;
  receiverId: number;
  content: string;
  type?: "text" | "game_invite" | "tournament_notification";
  gameInviteId?: string;
}

export interface SendMessageOutput {
  success: boolean;
  message?: any;
  sender?: {
    id: number;
    email: string;
    displayName?: string;
    avatar?: string;
  };
  receiver?: {
    id: number;
    email: string;
    displayName?: string;
    avatar?: string;
  };
  error?: string;
}

export interface GetMessagesInput {
  userId1: number;
  userId2: number;
  limit?: number;
  offset?: number;
}

export interface GetMessagesOutput {
  success: boolean;
  messages?: any[];
  error?: string;
}

export interface SendGameInviteInput {
  inviterId: number;
  inviteeId: number;
  tournamentId: number;
  expiresInMinutes?: number;
}

export interface SendGameInviteOutput {
  success: boolean;
  gameInvite?: GameInvite;
  message?: Message;
  error?: string;
}

export interface ConversationInfo {
  userId: number;
  user: {
    id: number;
    email: string;
    displayName?: string;
    avatar?: string;
    isOnline?: boolean;
  };
  lastMessage?: any;
  unreadCount: number;
}

export interface GetUserConversationsOutput {
  success: boolean;
  conversations?: ConversationInfo[];
  error?: string;
}

export interface SendNotificationInput {
  recipientIds: number[];
  content: string;
  systemAccountId: number;
}

export interface SendTournamentNotificationOutput {
  success: boolean;
  sentCount?: number;
  failedCount?: number;
  error?: string;
  details?: Array<{
    recipientId: number;
    success: boolean;
    error?: string;
  }>;
  messages?: Array<{
    id: string;
    content: string;
    senderId: number;
    receiverId: number;
    type: string;
    createdAt: Date;
    updatedAt: Date;
  }>;
}

export class ChatService {
  constructor(
    private messageRepository: MessageRepository,
    private gameInviteRepository: GameInviteRepository,
    private userRepository: UserRepository,
    private blockRepository: BlockRepository,
    private tournamentRepository: TournamentRepository
  ) {}

  async sendMessage(
    input: SendMessageInput,
    jwt: string
  ): Promise<SendMessageOutput> {
    try {
      // Check if sender exists
      const sender = await this.userRepository.findById(input.senderId, jwt);
      if (!sender) {
        return { success: false, error: "Sender not found" };
      }

      // Check if receiver exists
      const receiver = await this.userRepository.findById(
        input.receiverId,
        jwt
      );
      if (!receiver) {
        return { success: false, error: "Receiver not found" };
      }

      // Check if receiver has blocked sender
      const isBlocked = await this.blockRepository.isBlocked(
        input.receiverId,
        input.senderId,
        jwt
      );
      if (isBlocked) {
        return { success: false, error: "You are blocked by this user" };
      }

      const sanitizedContent = MessageSanitizer.sanitizeContent(input.content);
      if (!sanitizedContent) {
        return { success: false, error: "Message content is empty or invalid" };
      }

      // Create message
      const message = new Message({
        content: sanitizedContent,
        senderId: input.senderId,
        receiverId: input.receiverId,
        type: input.type || "text",
        gameInviteId: input.gameInviteId,
      });

      const savedMessage = await this.messageRepository.save(message);

      const plainMessage = {
        id: savedMessage.id,
        content: savedMessage.content,
        senderId: savedMessage.senderId,
        receiverId: savedMessage.receiverId,
        type: savedMessage.type,
        gameInviteId: savedMessage.gameInviteId,
        createdAt: savedMessage.createdAt,
        updatedAt: savedMessage.updatedAt,
      };

      const senderInfo = {
        id: sender.id!,
        email: sender.email,
        displayName: sender.displayName || undefined,
        avatar: sender.avatar || undefined,
      };

      const receiverInfo = {
        id: receiver.id!,
        email: receiver.email,
        displayName: receiver.displayName || undefined,
        avatar: receiver.avatar || undefined,
      };

      return {
        success: true,
        message: plainMessage,
        sender: senderInfo,
        receiver: receiverInfo,
      };
    } catch (error) {
      return { success: false, error: `Failed to send message: ${error}` };
    }
  }

  async getMessagesBetweenUsers(
    input: GetMessagesInput,
    jwt: string
  ): Promise<GetMessagesOutput> {
    try {
      // Check if user1 has blocked user2 or vice versa
      const isUser1BlockedByUser2 = await this.blockRepository.isBlocked(
        input.userId2,
        input.userId1,
        jwt
      );
      const isUser2BlockedByUser1 = await this.blockRepository.isBlocked(
        input.userId1,
        input.userId2,
        jwt
      );

      if (isUser1BlockedByUser2 || isUser2BlockedByUser1) {
        return { success: true, messages: [] }; // Return empty if blocked
      }

      const messages = await this.messageRepository.findMessagesBetweenUsers(
        input.userId1,
        input.userId2,
        input.limit,
        input.offset
      );

      // Convert Message entities to plain objects
      const plainMessages = messages.map((message) => ({
        id: message.id,
        content: message.content,
        senderId: message.senderId,
        receiverId: message.receiverId,
        type: message.type,
        gameInviteId: message.gameInviteId,
        createdAt: message.createdAt,
        updatedAt: message.updatedAt,
      }));

      return { success: true, messages: plainMessages };
    } catch (error) {
      return { success: false, error: `Failed to get messages: ${error}` };
    }
  }

  async sendGameInvite(
    input: SendGameInviteInput,
    jwt: string
  ): Promise<SendGameInviteOutput> {
    try {
      // Check if users exist
      const inviter = await this.userRepository.findById(input.inviterId, jwt);
      const invitee = await this.userRepository.findById(input.inviteeId, jwt);

      if (!inviter || !invitee) {
        return { success: false, error: "User not found" };
      }

      // Check if invitee has blocked inviter
      const isBlocked = await this.blockRepository.isBlocked(
        input.inviteeId,
        input.inviterId,
        jwt
      );
      if (isBlocked) {
        return { success: false, error: "You are blocked by this user" };
      }

      // Check for existing pending invites
      const pendingInvites =
        await this.gameInviteRepository.findPendingInvitesBetweenUsers(
          input.inviterId,
          input.inviteeId,
          input.tournamentId
        );

      if (pendingInvites.length > 0) {
        return { success: false, error: "A game invite is already pending" };
      }

      // Create game invite
      const expiresAt = new Date();
      expiresAt.setMinutes(
        expiresAt.getMinutes() + (input.expiresInMinutes || 5)
      );

      const gameInvite = new GameInvite({
        inviterId: input.inviterId,
        inviteeId: input.inviteeId,
        tournamentId: input.tournamentId,
        token: uuidv4(),
        status: "pending",
        expiresAt,
      });

      const savedGameInvite = await this.gameInviteRepository.save(gameInvite);

      // Create invitation message
      const inviteMessage = new Message({
        content: `${inviter.email} invited you to play Pong!\n\nClick the link below to join:\n${process.env.FRONTEND_BASE_URL}/game/invite/${savedGameInvite.token}`,
        senderId: input.inviterId,
        receiverId: input.inviteeId,
        type: "game_invite",
        gameInviteId: savedGameInvite.id,
      });

      const savedMessage = await this.messageRepository.save(inviteMessage);

      return {
        success: true,
        gameInvite: savedGameInvite,
        message: savedMessage,
      };
    } catch (error) {
      return { success: false, error: `Failed to send game invite: ${error}` };
    }
  }

  async getUserConversations(
    userId: number,
    jwt: string
  ): Promise<GetUserConversationsOutput> {
    try {
      // Get all unique users that have messaged or been messaged by this user
      const userConversations =
        await this.messageRepository.getUserConversations(userId);

      const conversations: ConversationInfo[] = [];

      for (const conversation of userConversations) {
        // Get the other user's information
        const otherUser = await this.userRepository.findById(
          conversation.userId,
          jwt
        );
        if (!otherUser) continue;

        // Check if this user is blocked
        const isBlocked = await this.blockRepository.isBlocked(
          userId,
          conversation.userId,
          jwt
        );
        if (isBlocked) continue;

        // Get the last message and convert to plain object
        let plainLastMessage = undefined;
        if (conversation.lastMessage) {
          plainLastMessage = {
            id: conversation.lastMessage.id,
            content: conversation.lastMessage.content,
            senderId: conversation.lastMessage.senderId,
            receiverId: conversation.lastMessage.receiverId,
            type: conversation.lastMessage.type,
            gameInviteId: conversation.lastMessage.gameInviteId,
            createdAt: conversation.lastMessage.createdAt,
            updatedAt: conversation.lastMessage.updatedAt,
          };
        }

        // Create conversation info
        const conversationInfo: ConversationInfo = {
          userId: conversation.userId,
          user: {
            id: otherUser.id!,
            email: otherUser.email,
            displayName: otherUser.displayName || undefined,
            avatar: otherUser.avatar || undefined,
            isOnline: otherUser.isOnline || false,
          },
          lastMessage: plainLastMessage,
          unreadCount: 0, // TODO: implement unread count
        };

        conversations.push(conversationInfo);
      }

      // Sort by last message timestamp (newest first)
      conversations.sort((a, b) => {
        const aTime = a.lastMessage?.createdAt || new Date(0);
        const bTime = b.lastMessage?.createdAt || new Date(0);
        return new Date(bTime).getTime() - new Date(aTime).getTime();
      });

      return { success: true, conversations };
    } catch (error) {
      console.error(`ChatService.getUserConversations: Error: ${error}`);
      return {
        success: false,
        error: `Failed to get user conversations: ${error}`,
      };
    }
  }

  async getGameInviteByToken(
    token: string,
    jwt: string
  ): Promise<{ success: boolean; gameInvite?: GameInvite; error?: string }> {
    try {
      const gameInvite = await this.gameInviteRepository.findByToken(token);
      if (!gameInvite) {
        return { success: false, error: "Game invite not found" };
      }
      return { success: true, gameInvite };
    } catch (error) {
      return { success: false, error: `Failed to get game invite: ${error}` };
    }
  }

  async acceptGameInvite(
    token: string,
    jwt: string,
    accepterId: number
  ): Promise<{ success: boolean; gameInvite?: GameInvite; error?: string }> {
    try {
      if (accepterId === undefined || accepterId === null) {
        return { success: false, error: "accepterId is missing" };
      }
      const gameInvite = await this.gameInviteRepository.findByToken(token);
      if (!gameInvite) {
        return { success: false, error: "Game invite not found" };
      }

      if (gameInvite.status === "accepted") {
        return { success: true, error: "Game invite already accepted" };
      }

      if (gameInvite.status !== "pending") {
        return {
          success: false,
          error: `This game invite is no longer valid.`,
        };
      }

      if (gameInvite.inviteeId != accepterId) {
        return {
          success: false,
          error: `Only the invited user can accept this game invite.`,
        };
      }

      const now = new Date();
      const expire = new Date(gameInvite.expiresAt);
      if (now > expire) {
        return { success: false, error: "Game invite has expired." };
      }

      const accepter = await this.userRepository.findById(accepterId, jwt);
      if (!accepter) {
        return { success: false, error: "accepter not found" };
      }

      await this.tournamentRepository.registerPlayerForTournament(
        gameInvite.tournamentId,
        accepter.displayName ?? accepter.email,
        jwt
      );

      this.gameInviteRepository.updateStatusById(gameInvite.id, "accepted");

      return { success: true, gameInvite };
    } catch (error) {
      return {
        success: false,
        error: `Failed to accept game invite: ${error}`,
      };
    }
  }

  async sendNotification(
    input: SendNotificationInput,
    jwt: string
  ): Promise<SendTournamentNotificationOutput> {
    try {
      // Use provided system account ID or default
      const systemAccountId = input.systemAccountId;
      const systemAccount = await this.userRepository.isSystemAccout(systemAccountId, jwt);
      if (!systemAccount) {
        return {
          success: false,
          error: `Authorization token is invalid`,
        };
      }

      let sentCount = 0;
      let failedCount = 0;
      const details: Array<{
        recipientId: number;
        success: boolean;
        error?: string;
      }> = [];
      const messages: Array<{
        id: string;
        content: string;
        senderId: number;
        receiverId: number;
        type: string;
        createdAt: Date;
        updatedAt: Date;
      }> = [];

      // Send notification to each recipient using sendMessage
      for (const recipientId of input.recipientIds) {
        try {
          // Skip if recipient is the system account itself
          if (recipientId === systemAccountId) {
            continue;
          }

          // Use existing sendMessage method which handles all checks
          const result = await this.sendMessage(
            {
              senderId: systemAccountId,
              receiverId: recipientId,
              content: input.content,
              type: "tournament_notification",
            },
            jwt
          );

          if (result.success && result.message) {
            sentCount++;
            details.push({
              recipientId,
              success: true,
            });
            // Add the message object to the messages array
            messages.push({
              id: result.message.id,
              content: result.message.content,
              senderId: result.message.senderId,
              receiverId: result.message.receiverId,
              type: result.message.type,
              createdAt: result.message.createdAt,
              updatedAt: result.message.updatedAt,
            });
          } else {
            failedCount++;
            details.push({
              recipientId,
              success: false,
              error: result.error,
            });
          }
        } catch (error) {
          console.error(
            `Failed to send notification to user ${recipientId}:`,
            error
          );
          failedCount++;
          details.push({
            recipientId,
            success: false,
            error: String(error),
          });
        }
      }

      return {
        success: true,
        sentCount,
        failedCount,
        details,
        messages,
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to send tournament notifications: ${error}`,
      };
    }
  }
}
