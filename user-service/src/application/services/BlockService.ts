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

  async blockUser(input: BlockUserInput): Promise<BlockUserOutput> {
    try {
      // Check if users exist
      const blocker = await this.userRepository.findById(input.blockerId);
      const blocked = await this.userRepository.findById(input.blockedId);

      if (!blocker || !blocked) {
        return { success: false, error: "User not found" };
      }

      // Check if already blocked
      const existingBlock = await this.blockRepository.findByBlockerAndBlocked(
        input.blockerId,
        input.blockedId
      );

      if (existingBlock) {
        return { success: false, error: "User is already blocked" };
      }

      // Create block
      const block = new Block({
        blockerId: input.blockerId,
        blockedId: input.blockedId,
      });

      const savedBlock = await this.blockRepository.save(block);
      return { success: true, block: savedBlock };
    } catch (error) {
      return { success: false, error: `Failed to block user: ${error}` };
    }
  }

  async unblockUser(input: UnblockUserInput): Promise<UnblockUserOutput> {
    try {
      // Check if block exists
      const existingBlock = await this.blockRepository.findByBlockerAndBlocked(
        input.blockerId,
        input.blockedId
      );

      if (!existingBlock) {
        return { success: false, error: "User is not blocked" };
      }

      await this.blockRepository.delete(input.blockerId, input.blockedId);
      return { success: true };
    } catch (error) {
      return { success: false, error: `Failed to unblock user: ${error}` };
    }
  }

   async isBlocked(blockerId: number, blockedId: number): Promise<IsBlockedOutput> {
	try {
		const isBlocked = await this.blockRepository.isBlocked(blockerId, blockedId);

		return {success: true, isBlocked: isBlocked}

	} catch(err) {
		return {success: false, isBlocked: false, error: 'Failed to check the user is bloked'}

	}
  }
}
