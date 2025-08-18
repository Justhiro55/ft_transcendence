export interface UserProps {
	id?: number;
	email: string;
	passwordHash: string;
	displayName?: string;
	avatar?: string;
	isOnline?: boolean;
	lastSeen?: Date;
	isTwoFactorEnabled: boolean;
	twoFactorSecret?: Uint8Array;
	createdAt?: Date;
	updatedAt?: Date;
  isRegisteredPassword: boolean;
  isConnectedWithGoogle: boolean;
  sessionId?: string;
  sessionExpire?: Date;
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

	public get twoFactorSecret(): Uint8Array | undefined {
		return this.props.twoFactorSecret;
	}

	public set twoFactorSecret(secret: Uint8Array | null | undefined) {
		this.props.twoFactorSecret = secret || undefined;
	}

	public get createdAt(): Date | undefined {
		return this.props.createdAt;
	}

	public get updatedAt(): Date | undefined {
		return this.props.updatedAt;
	}

	public enableTwoFactor(secret: Uint8Array): void {
		this.props.isTwoFactorEnabled = true;
		this.props.twoFactorSecret = secret;
	}

	public disableTwoFactor(): void {
		this.props.isTwoFactorEnabled = false;
		this.props.twoFactorSecret = undefined;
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

  public get sessionId(): string | undefined {
		return this.props.sessionId;
	} 

	public set sessionId(sessionId: string) {
		this.props.sessionId = sessionId;
	}

  public get sessionExpire(): Date | undefined {
		return this.props.sessionExpire;
	} 

	public set sessionExpire(expire: Date) {
		this.props.sessionExpire = expire;
	}
}
