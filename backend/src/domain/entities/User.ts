export interface UserProps {
	id?: number;
	email: string;
	passwordHash: string;
	displayName?: string;
	avatar?: string;
	isOnline?: boolean;
	lastSeen?: Date;
	isTwoFactorEnabled: boolean;
	twoFactorSecret?: string;
	createdAt?: Date;
	updatedAt?: Date;
  isRegisteredPassword: boolean;
  isConnectedWithGoogle: boolean;
}

export class User {
	private props: UserProps;

	constructor(props: UserProps) {
		this.props = props;
	}

	public get id(): number | undefined {
		return this.props.id;
	}

	public get email(): string {
		return this.props.email;
	}

	public set email(email: string) {
		this.props.email = email;
	}

	public get passwordHash(): string {
		return this.props.passwordHash;
	}

	public set passwordHash(hash: string) {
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

	public set twoFactorSecret(secret: string | null | undefined) {
		this.props.twoFactorSecret = secret || undefined;
	}

	public get createdAt(): Date | undefined {
		return this.props.createdAt;
	}

	public get updatedAt(): Date | undefined {
		return this.props.updatedAt;
	}

	public enableTwoFactor(secret: string): void {
		this.props.isTwoFactorEnabled = true;
		this.props.twoFactorSecret = secret;
	}

	public disableTwoFactor(): void {
		this.props.isTwoFactorEnabled = false;
		this.props.twoFactorSecret = undefined;
	}
	public get isRegisterdPassword(): boolean {
		return this.props.isRegisterdPassword;
	}

	public set isRegisterdPassword(stat: boolean) {
		this.props.isRegisterdPassword = stat;
	}

  public get isConnectedWithGoogle(): boolean {
		return this.props.isConnectedWithGoogle;
	} 

	public set isConnectedWithGoogle(stat: boolean) {
		this.props.isConnectedWithGoogle = stat;
	}

	public get displayName(): string | undefined {
		return this.props.displayName;
	}

	public set displayName(displayName: string | undefined) {
		this.props.displayName = displayName;
	}

	public get avatar(): string | undefined {
		return this.props.avatar;
	}

	public set avatar(avatar: string | undefined) {
		this.props.avatar = avatar;
	}

	public get isOnline(): boolean {
		return this.props.isOnline || false;
	}

	public set isOnline(isOnline: boolean) {
		this.props.isOnline = isOnline;
		if (!isOnline) {
			this.props.lastSeen = new Date();
		}
	}

	public get lastSeen(): Date | undefined {
		return this.props.lastSeen;
	}

	public set lastSeen(lastSeen: Date | undefined) {
		this.props.lastSeen = lastSeen;
	}
	public get isRegisteredPassword(): boolean {
		return this.props.isRegisteredPassword;
	}

	public set isRegisteredPassword(stat: boolean) {
		this.props.isRegisteredPassword = stat;
	}

  public get isConnectedWithGoogle(): boolean {
		return this.props.isConnectedWithGoogle;
	} 

	public set isConnectedWithGoogle(stat: boolean) {
		this.props.isConnectedWithGoogle = stat;
	}
}
