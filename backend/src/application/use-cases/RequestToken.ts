import { Player } from "../../domain/entities/Player.js";
import { Alias } from "../../domain/value-objects/Alias.js";
import { JwtService } from "../ports/JwtService.js";
import { PlayerRepository } from "../ports/PlayerRepository.js";
import { RequestTokenInput } from "../dto/RequestTokenInput.js";
import { RequestTokenOutput } from "../dto/RequestTokenOutput.js";




export class RequestToken {
	constructor(
		private readonly playerRepository: PlayerRepository,
		private readonly jwtService: JwtService
	) {}

	public async execute(input: RequestTokenInput): Promise<RequestTokenOutput> {
		const alias = new Alias(input.alias);

		let player = await this.playerRepository.findByAlias(alias);

		if(!player){
			player = new Player({
				alias,
				isTwoFactorEnabled: false,
			});
			await this.playerRepository.save(player);
		}

		const token = this.jwtService.sign({
			alias: alias.getValue(),
			isTwoFactorEnabled: player.isTwoFactorEnabled,
		});

		return { token };
	}
}

