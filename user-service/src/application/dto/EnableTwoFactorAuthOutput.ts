export interface EnableTwoFactorAuthOutput {
	secret: Uint8Array;
	qrCodeUrl: string;
}
