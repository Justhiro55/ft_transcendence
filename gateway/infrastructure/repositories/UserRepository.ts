// ユーザー情報取得リポジトリ
import fetch from 'node-fetch';
import https from 'https';
import fs from 'fs';

// CA証明書を使用した安全なHTTPS agent
const caCert = fs.readFileSync('/app/certs/ca.crt');
const httpsAgent = new https.Agent({
  ca: caCert,
  rejectUnauthorized: true
});

export class UserRepository {
  async getById(userId: number, jwt: string) {
    const baseUrl =
      process.env.USER_SERVICE_BASE_URL ?? "https://user-service:3000";
      const res = await fetch(`${baseUrl}/api/users/${userId}/profile`, {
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