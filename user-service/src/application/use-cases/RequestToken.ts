import { User } from "../../domain/entities/User.js";
import { JwtService } from "../ports/JwtService.js";
import { UserRepository } from "../ports/UserRepository.js";
import { RequestTokenInput } from "../dto/RequestTokenInput.js";
import { RequestTokenOutput } from "../dto/RequestTokenOutput.js";

export class RequestToken {
	constructor(
		private readonly userRepository: UserRepository,
		private readonly jwtService: JwtService
	) {}

	public async execute(input: RequestTokenInput): Promise<RequestTokenOutput> {
		let user = await this.userRepository.findByEmail(input.email);

		if(!user){
			user = new User({
				email: input.email,
				passwordHash: input.passwordHash || '',
				isTwoFactorEnabled: false,
				isRegisteredPassword: true,
				isConnectedWithGoogle: false,
			});
			await this.userRepository.save(user);
		}

		const token = this.jwtService.sign({
			email: user.email,
			userId: user.id,
			isTwoFactorEnabled: user.isTwoFactorEnabled,
		});

		return { token };
	}
}

