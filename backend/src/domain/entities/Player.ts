import { Alias } from "../value-objects/Alias.js";

export interface PlayerProps {
	id?: string;
	alias: Alias;
	passwordHash?: string;
	isTwoFactorEnabled: boolean;
	twoFactorSecret?: string;
}

export class Player {
	private props: PlayerProps;

	constructor(props: PlayerProps) {
		this.props = props;
	}

	public get id(): string | undefined {
		return this.props.id;
	}

	public get alias(): Alias {
		return this.props.alias;
	}

	public set alias(alias: Alias) {
		this.props.alias = alias;
	}

	public get passwordHash(): string | undefined {
		return this.props.passwordHash;
	}

	public set passwordHash(hash: string | undefined) {
		this.props.passwordHash = hash;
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

