export interface JwtService {
	sign(payload: object, expries?: string): string;
	verify(token: string): object;
}


