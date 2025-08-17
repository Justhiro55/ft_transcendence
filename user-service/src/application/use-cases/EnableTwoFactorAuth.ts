import { UserRepository } from "../ports/UserRepository.js";
import { TwoFactorProvider } from "../ports/TwoFactorProvider.js";
import { EnableTwoFactorAuthOutput } from "../dto/EnableTwoFactorAuthOutput.js";
import { EnableTwoFactorAuthInput } from "../dto/EnableTwoFactorAuthInput.js";

export class EnableTwoFactorAuth {
	constructor(
		private readonly userRepository: UserRepository,
		private readonly twoFactorProvider: TwoFactorProvider
	) { }

	public async execute(input: EnableTwoFactorAuthInput): Promise<EnableTwoFactorAuthOutput> {
		const user = await this.userRepository.findByEmail(input.email);

		if (!user) {
			throw new Error('User not found');
		}

		const secret = this.twoFactorProvider.generateSecret();
		user.enableTwoFactor(secret);

		await this.userRepository.save(user);

		const qrCodeUrl = this.twoFactorProvider.generateQRcode(secret, user.email);

		return { secret, qrCodeUrl };
	}
}


