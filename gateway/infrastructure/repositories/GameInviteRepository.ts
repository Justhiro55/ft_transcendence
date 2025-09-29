// TypeScript
import fetch from 'node-fetch';
import https from 'https';
import fs from 'fs';

// CA証明書を使用した安全なHTTPS agent
const caCert = fs.readFileSync('/app/certs/ca.crt');
const httpsAgent = new https.Agent({
  ca: caCert,
  rejectUnauthorized: true
});

export class GameInviteRepository {
  async getByToken(token: string, jwt: string) {
    const baseUrl =
      process.env.LIVECHAT_SERVICE_URL ?? "https://livechat-service:3000";
    const response = await fetch(`${baseUrl}/api/chat/game-invite/${token}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
      agent: httpsAgent,
    });
    if (!response.ok) {
      throw new Error("Failed to fetch game invite");
    }
    return await response.json();
  }
}
