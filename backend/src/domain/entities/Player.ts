import { Alias } from "../value-objects/Alias.js";

export interface PlayerProps {
	id?: number;
	alias: Alias;
	isTwoFactorEnabled: boolean;
	twoFactorSecret?: string;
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

	public get isTwoFactorEnabled(): boolean {
		return this.props.isTwoFactorEnabled;
	}

	public set isTwoFactorEnabled(enabled: boolean) {
		this.props.isTwoFactorEnabled = enabled;
	}

	public get twoFactorSecret(): string | undefined {
		return this.props.twoFactorSecret;
	}

	public enableTwoFactor(secret: string): void {
		this.props.isTwoFactorEnabled = true;
		this.props.twoFactorSecret = secret;
	}

	public disableTwoFactor(): void {
		this.props.isTwoFactorEnabled = false;
		this.props.twoFactorSecret = undefined;
	}
}

