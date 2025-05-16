interface Player {
  id: number;
  alias: string;
  isTwoFactorEnabled: boolean;
}

const MOCK_PLAYERS: Player[] = [
  { id: 1, alias: "Player1", isTwoFactorEnabled: true },
  { id: 2, alias: "Player2", isTwoFactorEnabled: false },
  { id: 3, alias: "Player3", isTwoFactorEnabled: true },
  { id: 4, alias: "Player4", isTwoFactorEnabled: false },
  { id: 5, alias: "Player5", isTwoFactorEnabled: true }
];

class Api {
  private baseUrl: string;
  constructor() {
    this.baseUrl = `http://localhost:${import.meta.env.VITE_AUTH_SERVICE_PORT}/api/players`;
  }

  async getAllPlayers(): Promise<Player[]> {
    try {
      const response = await fetch(this.baseUrl);
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching players:', error);
      return [];
    }
  }

  async getPlayerById(id: number): Promise<Player | null> {
    try {
      const response = await fetch(`${this.baseUrl}/${id}`);
      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`Error fetching player ${id}:`, error);
      return null;
    }
  }

  async createPlayer(alias: string): Promise<Player | null> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ alias }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating player:', error);
      return null;
    }
  }

  async updatePlayer(id: number, data: Partial<Player>): Promise<Player | null> {
    try {
      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Error updating player ${id}:`, error);
      return null;
    }
  }

  async deletePlayer(id: number): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return true;
    } catch (error) {
      console.error(`Error deleting player ${id}:`, error);
      return false;
    }
  }
}

export const api = new Api();
