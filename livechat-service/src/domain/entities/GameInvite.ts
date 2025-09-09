export interface GameInviteProps {
	id?: string;
	inviterId: number;
	inviteeId: number;
	tournamentId: number;
	token: string;
	status: 'pending' | 'accepted' | 'declined' | 'expired';
	expiresAt: Date;
	createdAt?: Date;
	updatedAt?: Date;
}

export class GameInvite {
	private props: GameInviteProps;

	constructor(props: GameInviteProps) {
		if (props.inviterId === props.inviteeId) {
			throw new Error('User cannot invite themselves');
		}
		this.props = props;
	}

	public get tournamentId(): number {
		return this.props.tournamentId;
	}

	public get token(): string {
		return this.props.token;
	}

	public get id(): string | undefined {
		return this.props.id;
	}

	public get inviterId(): number {
		return this.props.inviterId;
	}

	public get inviteeId(): number {
		return this.props.inviteeId;
	}

	public get status(): 'pending' | 'accepted' | 'declined' | 'expired' {
		return this.props.status;
	}


	public get expiresAt(): Date {
		return this.props.expiresAt;
	}

	public get createdAt(): Date | undefined {
		return this.props.createdAt;
	}

	public get updatedAt(): Date | undefined {
		return this.props.updatedAt;
	}

	public accept(): void {
		if (this.props.status !== 'pending') {
			throw new Error('Can only accept pending invites');
		}
		if (this.isExpired()) {
			throw new Error('Cannot accept expired invite');
		}
		this.props.status = 'accepted';
	}

	public decline(): void {
		if (this.props.status !== 'pending') {
			throw new Error('Can only decline pending invites');
		}
		this.props.status = 'declined';
	}

	public expire(): void {
		if (this.props.status === 'pending') {
			this.props.status = 'expired';
		}
	}

	public isExpired(): boolean {
		return this.props.expiresAt < new Date() || this.props.status === 'expired';
	}

	public isPending(): boolean {
		return this.props.status === 'pending' && !this.isExpired();
	}

	public isFromUser(userId: number): boolean {
		return this.props.inviterId === userId;
	}

	public isToUser(userId: number): boolean {
		return this.props.inviteeId === userId;
	}

}
