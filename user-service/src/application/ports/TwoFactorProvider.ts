export interface TwoFactorProvider {
	generateSecret(): Uint8Array;
	generateQRcode(secret: Uint8Array, identifier: string): string;
}


