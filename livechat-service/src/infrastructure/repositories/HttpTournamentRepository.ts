import fetch from "node-fetch";
import https from "https";
import fs from "fs";
import { TournamentRepository } from "../../application/ports/TournamentRepository.js";

// CA証明書を使用した安全なHTTPS agent
const caCert = fs.readFileSync('/app/certs/ca.crt');
const httpsAgent = new https.Agent({
  ca: caCert,
  rejectUnauthorized: true
});

const GAME_SERVICE_BASE_URL = process.env.GAME_SERVICE_BASE_URL || "https://pingpong-service:3000";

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
				agent: httpsAgent,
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