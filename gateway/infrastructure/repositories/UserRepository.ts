// ユーザー情報取得リポジトリ
import fetch from 'node-fetch';
export class UserRepository {
  async getById(userId: number, jwt: string) {
    const baseUrl =
      process.env.USER_SERVICE_URL ?? "http://user-service:3000";
      const res = await fetch(`${baseUrl}/api/users/${userId}/profile`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (!res.ok) return null;
    return await res.json();
  }
}