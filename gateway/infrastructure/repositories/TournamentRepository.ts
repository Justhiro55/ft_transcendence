// トーナメント情報取得リポジトリ
import fetch from 'node-fetch';
export class TournamentRepository {
  async getById(tournamentId: number, jwt: string) {
    const baseUrl =
      process.env.PINGPONG_SERVICE_URL ?? "http://pingpong-service:3000";
      const res = await fetch(`${baseUrl}/api/tournaments/${tournamentId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (!res.ok) return null;
    return await res.json();
  }
}