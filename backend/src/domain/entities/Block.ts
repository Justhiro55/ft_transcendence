export interface BlockProps {
	id?: number;
	blockerId: number;
	blockedId: number;
	createdAt?: Date;
}

export class Block {
	private props: BlockProps;

	constructor(props: BlockProps) {
		if (props.blockerId === props.blockedId) {
			throw new Error('User cannot block themselves');
		}
		this.props = props;
	}

	public get id(): number | undefined {
		return this.props.id;
	}

	public get blockerId(): number {
		return this.props.blockerId;
	}

	public get blockedId(): number {
		return this.props.blockedId;
	}

	public get createdAt(): Date | undefined {
		return this.props.createdAt;
	}

	public isBlockedBy(userId: number): boolean {
		return this.props.blockerId === userId;
	}

	public isBlocking(userId: number): boolean {
		return this.props.blockedId === userId;
	}

	public involvesUser(userId: number): boolean {
		return this.props.blockerId === userId || this.props.blockedId === userId;
	}
}
