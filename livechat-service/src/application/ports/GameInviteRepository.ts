import { GameInvite } from '../../domain/entities/GameInvite.js';

export interface GameInviteRepository {
	save(gameInvite: GameInvite): Promise<GameInvite>;
	findById(id: string): Promise<GameInvite | null>;
	findByInviteeId(inviteeId: number): Promise<GameInvite[]>;
	findByInviterId(inviterId: number): Promise<GameInvite[]>;
	findPendingInvitesBetweenUsers(inviterId: number, inviteeId: number, tournamentId: number): Promise<GameInvite[]>;
	expireOldInvites(): Promise<void>;
	deleteExpiredInvites(): Promise<void>;
	findByToken(token: string): Promise<GameInvite | null>;
	updateStatusById(id: string | undefined, status: string): Promise<boolean>;
}