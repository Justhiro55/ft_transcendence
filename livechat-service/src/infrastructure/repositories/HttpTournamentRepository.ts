import fetch from "node-fetch";
import { TournamentRepository } from "../../application/ports/TournamentRepository.js";

const GAME_SERVICE_BASE_URL = process.env.GAME_SERVICE_BASE_URL || "http://pingpong-service:3000";

export class HttpTournamentRepository implements TournamentRepository {

	async registerPlayerForTournament(tournamentId: number, alias: string, jwt: string): Promise<boolean> {
		try {
			const res = await fetch(`${GAME_SERVICE_BASE_URL}/api/tournaments/${tournamentId}/players/register`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${jwt}`,
				},
				body: JSON.stringify({ alias }),
			});
			const data = await res.json() as { success: boolean; error?: string };
			if (!res.ok) {
			  throw new Error(data.error || `Failed to register player for tournament: ${res.status}`);
			}
			return true;
		} catch (err: any) {
			console.error("registerPlayerForTournament error:", err);
			throw err;
		}
	}
}