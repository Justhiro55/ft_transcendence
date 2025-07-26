export interface MessageProps {
	id?: string;
	content: string;
	senderId: number;
	receiverId: number;
	type: 'text' | 'game_invite' | 'tournament_notification';
	gameInviteId?: string;
	isRead: boolean;
	createdAt?: Date;
	updatedAt?: Date;
}

export class Message {
	private props: MessageProps;

	constructor(props: MessageProps) {
		this.props = props;
	}

	public get id(): string | undefined {
		return this.props.id;
	}

	public get content(): string {
		return this.props.content;
	}

	public set content(content: string) {
		if (content.length === 0) {
			throw new Error('Message content cannot be empty');
		}
		if (content.length > 1000) {
			throw new Error('Message content cannot exceed 1000 characters');
		}
		this.props.content = content;
	}

	public get senderId(): number {
		return this.props.senderId;
	}

	public get receiverId(): number {
		return this.props.receiverId;
	}

	public get type(): 'text' | 'game_invite' | 'tournament_notification' {
		return this.props.type;
	}

	public get gameInviteId(): string | undefined {
		return this.props.gameInviteId;
	}

	public set gameInviteId(gameInviteId: string | undefined) {
		this.props.gameInviteId = gameInviteId;
	}

	public get isRead(): boolean {
		return this.props.isRead;
	}

	public markAsRead(): void {
		this.props.isRead = true;
	}

	public get createdAt(): Date | undefined {
		return this.props.createdAt;
	}

	public get updatedAt(): Date | undefined {
		return this.props.updatedAt;
	}

	public isFromUser(userId: number): boolean {
		return this.props.senderId === userId;
	}

	public isToUser(userId: number): boolean {
		return this.props.receiverId === userId;
	}

	public isGameInvite(): boolean {
		return this.props.type === 'game_invite';
	}

	public isTournamentNotification(): boolean {
		return this.props.type === 'tournament_notification';
	}
}
