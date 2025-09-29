import { Block } from "../../domain/entities/Block.js";
import { BlockRepository } from "../ports/BlockRepository.js";
import { UserRepository } from "../ports/UserRepository.js";

export interface BlockUserInput {
  blockerId: number;
  blockedId: number;
}

export interface BlockUserOutput {
  success: boolean;
  block?: Block;
  error?: string;
}

export interface UnblockUserInput {
  blockerId: number;
  blockedId: number;
}

export interface UnblockUserOutput {
  success: boolean;
  error?: string;
}

export interface IsBlockedOutput {
	success: boolean;
	isBlocked: boolean;
	error?: string;
}

export class BlockService {
  constructor(
    private blockRepository: BlockRepository,
    private userRepository: UserRepository
  ) {}

  private logOperation(operation: string, blockerId: number, blockedId: number, additionalInfo: any = {}) {
    console.log(`[BlockService] Operation: ${operation}, BlockerId: ${blockerId}, BlockedId: ${blockedId}`, additionalInfo);
  }

  private logError(operation: string, blockerId: number, blockedId: number, error: any) {
    console.error(`[BlockService] Error in ${operation}, BlockerId: ${blockerId}, BlockedId: ${blockedId}`, error);
  }

  async blockUser(input: BlockUserInput): Promise<BlockUserOutput> {
    const traceId = `block_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.logOperation('BLOCK_REQUEST', input.blockerId, input.blockedId, { traceId });

    try {
      // Check if users exist
      const blocker = await this.userRepository.findById(input.blockerId);
      const blocked = await this.userRepository.findById(input.blockedId);

      if (!blocker || !blocked) {
        this.logOperation('BLOCK_FAILED', input.blockerId, input.blockedId, { 
          traceId, 
          reason: 'User not found',
          blockerExists: !!blocker,
          blockedExists: !!blocked
        });
        return { success: false, error: "User not found" };
      }

      // Check if already blocked
      const existingBlock = await this.blockRepository.findByBlockerAndBlocked(
        input.blockerId,
        input.blockedId
      );

      if (existingBlock) {
        this.logOperation('BLOCK_IDEMPOTENT', input.blockerId, input.blockedId, { 
          traceId,
          reason: 'Already blocked',
          existingBlockId: existingBlock.id
        });
        return { success: true, block: existingBlock };
      }

      // Create block
      const block = new Block({
        blockerId: input.blockerId,
        blockedId: input.blockedId,
      });

      const savedBlock = await this.blockRepository.save(block);
      this.logOperation('BLOCK_SUCCESS', input.blockerId, input.blockedId, { 
        traceId,
        blockId: savedBlock.id,
        stateTransition: 'unblocked -> blocked'
      });
      
      return { success: true, block: savedBlock };
    } catch (error) {
      this.logError('BLOCK_ERROR', input.blockerId, input.blockedId, { traceId, error });
      return { success: false, error: `Failed to block user: ${error}` };
    }
  }

  async unblockUser(input: UnblockUserInput): Promise<UnblockUserOutput> {
    const traceId = `unblock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.logOperation('UNBLOCK_REQUEST', input.blockerId, input.blockedId, { traceId });

    try {
      // Check if block exists
      const existingBlock = await this.blockRepository.findByBlockerAndBlocked(
        input.blockerId,
        input.blockedId
      );

      if (!existingBlock) {
        this.logOperation('UNBLOCK_IDEMPOTENT', input.blockerId, input.blockedId, { 
          traceId,
          reason: 'User is not blocked'
        });
        return { success: true };
      }

      await this.blockRepository.delete(input.blockerId, input.blockedId);
      this.logOperation('UNBLOCK_SUCCESS', input.blockerId, input.blockedId, { 
        traceId,
        deletedBlockId: existingBlock.id,
        stateTransition: 'blocked -> unblocked'
      });
      
      return { success: true };
    } catch (error) {
      this.logError('UNBLOCK_ERROR', input.blockerId, input.blockedId, { traceId, error });
      return { success: false, error: `Failed to unblock user: ${error}` };
    }
  }

  async isBlocked(blockerId: number, blockedId: number): Promise<IsBlockedOutput> {
    const traceId = `check_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.logOperation('CHECK_BLOCK_REQUEST', blockerId, blockedId, { traceId });

    try {
      const isBlocked = await this.blockRepository.isBlocked(blockerId, blockedId);

      this.logOperation('CHECK_BLOCK_SUCCESS', blockerId, blockedId, { 
        traceId,
        result: isBlocked
      });

      return { success: true, isBlocked: isBlocked };
    } catch (error) {
      this.logError('CHECK_BLOCK_ERROR', blockerId, blockedId, { traceId, error });
      return { success: false, isBlocked: false, error: 'Failed to check if user is blocked' };
    }
  }

  async getBlockedUsers(blockerId: number): Promise<{ success: boolean; blockedUsers?: any[]; error?: string }> {
    const traceId = `get_blocked_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.logOperation('GET_BLOCKED_USERS_REQUEST', blockerId, 0, { traceId });

    try {
      const blocks = await this.blockRepository.findBlockedUsersByBlocker(blockerId);
      
      this.logOperation('GET_BLOCKED_USERS_SUCCESS', blockerId, 0, { 
        traceId,
        count: blocks.length
      });

      const blockedUsers = blocks.map(block => ({
        id: block.id,
        blockerId: block.blockerId,
        blockedId: block.blockedId,
        createdAt: block.createdAt
      }));

      return { success: true, blockedUsers };
    } catch (error) {
      this.logError('GET_BLOCKED_USERS_ERROR', blockerId, 0, { traceId, error });
      return { success: false, error: 'Failed to get blocked users' };
    }
  }

  async checkMultipleBlockStatus(blockerId: number, targetUserIds: number[]): Promise<{ 
    success: boolean; 
    blockStatuses?: { userId: number; isBlocked: boolean }[]; 
    error?: string 
  }> {
    const traceId = `check_multi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.logOperation('CHECK_MULTIPLE_BLOCK_REQUEST', blockerId, 0, { 
      traceId,
      targetUserIds,
      targetCount: targetUserIds.length 
    });

    try {
      const blockStatuses = await Promise.all(
        targetUserIds.map(async (targetId) => {
          const isBlocked = await this.blockRepository.isBlocked(blockerId, targetId);
          return { userId: targetId, isBlocked };
        })
      );

      this.logOperation('CHECK_MULTIPLE_BLOCK_SUCCESS', blockerId, 0, { 
        traceId,
        totalChecked: blockStatuses.length,
        blockedCount: blockStatuses.filter(s => s.isBlocked).length
      });

      return { success: true, blockStatuses };
    } catch (error) {
      this.logError('CHECK_MULTIPLE_BLOCK_ERROR', blockerId, 0, { traceId, error });
      return { success: false, error: 'Failed to check multiple block statuses' };
    }
  }
}
