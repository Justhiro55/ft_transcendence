import { Alias } from "../value-objects/Alias.js";

export interface PlayerProps {
	id?: number;
	alias: Alias;
	userId: number;
	createdAt?: Date;
	updatedAt?: Date;
}

export class Player {
	private props: PlayerProps;

	constructor(props: PlayerProps) {
		this.props = props;
	}

	public get id(): number | undefined {
		return this.props.id;
	}

	public get alias(): Alias {
		return this.props.alias;
	}

	public set alias(alias: Alias) {
		this.props.alias = alias;
	}

	public get userId(): number {
		return this.props.userId;
	}

	public get createdAt(): Date | undefined {
		return this.props.createdAt;
	}

	public get updatedAt(): Date | undefined {
		return this.props.updatedAt;
	}
}

