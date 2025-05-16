import { Alias } from "../../domain/value-objects/Alias.js";
import { PlayerRepository } from "../ports/PlayerRepository.js";
import { TwoFactorProvider } from "../ports/TwoFactorProvider.js";
import { EnableTwoFactorAuthOutput } from "../dto/EnableTwoFactorAuthOutput.js";
import { EnableTwoFactorAuthInput } from "../dto/EnableTwoFactorAuthInput.js";

export class EnableTwoFactorAuth {
	constructor(
		private readonly playerRepository: PlayerRepository,
		private readonly twoFactorProvider: TwoFactorProvider
	) { }

	public async execute(input: EnableTwoFactorAuthInput): Promise<EnableTwoFactorAuthOutput> {
		const alias = new Alias(input.alias);

		const player = await this.playerRepository.findByAlias(alias);

		if (!player) {
			throw new Error('Player not found');
		}

		const secret = this.twoFactorProvider.generateSecret();
		player.enableTwoFactor(secret);

		await this.playerRepository.save(player);

		const qrCodeUrl = this.twoFactorProvider.generateQRcode(secret, player.alias.getValue());

		return { secret, qrCodeUrl };
	}
}


