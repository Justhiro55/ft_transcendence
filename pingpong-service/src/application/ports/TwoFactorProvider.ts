export interface TwoFactorProvider {
	generateSecret(): string;
	generateQRcode(secret: string, identifier: string): string;
}


