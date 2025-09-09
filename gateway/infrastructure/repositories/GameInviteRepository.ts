// TypeScript
export class GameInviteRepository {
  async getByToken(token: string, jwt: string) {
    const baseUrl =
      process.env.LIVECHAT_SERVICE_URL ?? "http://livechat-service:3000";
    const response = await fetch(`${baseUrl}/api/chat/game-invite/${token}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (!response.ok) {
      throw new Error("Failed to fetch game invite");
    }
    return await response.json();
  }
}
