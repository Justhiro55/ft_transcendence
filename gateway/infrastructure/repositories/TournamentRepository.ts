// トーナメント情報取得リポジトリ
import fetch from 'node-fetch';
import https from 'https';
import fs from 'fs';

// CA証明書を使用した安全なHTTPS agent
const caCert = fs.readFileSync('/app/certs/ca.crt');
const httpsAgent = new https.Agent({
  ca: caCert,
  rejectUnauthorized: true
});

export class TournamentRepository {
  async getById(tournamentId: number, jwt: string) {
    const baseUrl =
      process.env.PINGPONG_SERVICE_URL ?? "https://pingpong-service:3000";
      const res = await fetch(`${baseUrl}/api/tournaments/${tournamentId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
      agent: httpsAgent,
    });
    if (!res.ok) return null;
    return await res.json();
  }
}