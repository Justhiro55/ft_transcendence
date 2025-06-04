interface Player {
  id: number;
  alias: string;
  isTwoFactorEnabled: boolean;
}

class Api {
  private baseUrl: string;
  constructor() {
    this.baseUrl = `http://localhost:${import.meta.env.VITE_BACKEND_PORT}/api/players`;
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

  async updatePlayer(
    id: number,
    data: Partial<Player>
  ): Promise<Player | null> {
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
