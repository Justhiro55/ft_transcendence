import fetch from "node-fetch";
import https from "https";
import fs from "fs";
import { BlockRepository } from "../../application/ports/BlockRepository.js";

// CA証明書を使用した安全なHTTPS agent
const caCert = fs.readFileSync('/app/certs/ca.crt');
const httpsAgent = new https.Agent({
  ca: caCert,
  rejectUnauthorized: true
});

export interface IsBlockedApiResponseData {
	success: boolean;
	isBlocked: boolean;
	error?: string;
}

export class HttpBlockRepository implements BlockRepository {
  private userServiceUrl: string;

  constructor(userServiceUrl: string) {
	this.userServiceUrl = userServiceUrl;
  }

	async isBlocked(blockerId: number, blockedId: number, jwt: string): Promise<boolean> {
		const res = await fetch(`${this.userServiceUrl}/users/block/is-blocked?blockerId=${blockerId}&blockedId=${blockedId}`, {
		headers: {
			Authorization: `Bearer ${jwt}`,
		},
		agent: httpsAgent,
		});

		const data = await res.json() as IsBlockedApiResponseData;
		if (!data.success) return false;
		return !!data.isBlocked;
	}
}