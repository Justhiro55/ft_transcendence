import { GameRepository } from "../../application/ports/GameRepository.js";
import { Game, GameState, GameStatus, GamePlayer, Ball } from "../../domain/entities/Game.js";
import { DatabaseConnection } from "../database/connection.js";
import { Database } from "sqlite";

export class SqliteGameRepository implements GameRepository {
  private async toDomain(row: any, db: Database): Promise<Game | null> {
    if (!row) return null;

    const playerRows = await db.all(
      "SELECT player_id FROM game_players WHERE game_id = ?",
      row.id
    );
    const playerIds = playerRows.map((p: any) => p.player_id.toString());

    const stateRow = await db.get(
        "SELECT players, ball, last_update FROM game_states WHERE game_id = ?",
        row.id
    );

    let gameState: GameState | undefined;
    if (stateRow) {
        gameState = {
            players: JSON.parse(stateRow.players) as GamePlayer[],
            ball: JSON.parse(stateRow.ball) as Ball,
            lastUpdate: new Date(stateRow.last_update),
        };
    } else {
        // This case should ideally not happen if data is consistent
        // For now, let's create a default state or handle error
        console.warn(`Game state not found for game ${row.id}, creating default.`);
        gameState = {
            players: playerIds.map(id => ({ id, score: 0, paddlePosition: 50 })),
            ball: { x: 50, y: 50, velocityX: 1, velocityY: 1 },
            lastUpdate: new Date(row.updated_at), // Use game's updatedAt as a fallback
        };
    }


    return {
      id: row.id,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      status: row.status as GameStatus,
      players: playerIds,
      winner: row.winner_id ? row.winner_id.toString() : undefined,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
      state: gameState,
    };
  }

  async create(game: Game): Promise<Game> {
    const db = await DatabaseConnection.getInstance();
    await db.run("BEGIN TRANSACTION;");
    try {
      await db.run(
        "INSERT INTO games (id, created_at, updated_at, status, winner_id, metadata) VALUES (?, ?, ?, ?, ?, ?)",
        game.id,
        game.createdAt.toISOString(),
        game.updatedAt.toISOString(),
        game.status,
        game.winner,
        game.metadata ? JSON.stringify(game.metadata) : null
      );

      for (const playerId of game.players) {
        await db.run(
          "INSERT INTO game_players (game_id, player_id) VALUES (?, ?)",
          game.id,
          playerId
        );
      }

      await db.run(
        "INSERT INTO game_states (game_id, players, ball, last_update) VALUES (?, ?, ?, ?)",
        game.id,
        JSON.stringify(game.state.players),
        JSON.stringify(game.state.ball),
        game.state.lastUpdate.toISOString()
      );

      await db.run("COMMIT;");
    } catch (error) {
      await db.run("ROLLBACK;");
      console.error("Error creating game:", error);
      throw error;
    }
    return game;
  }

  async findById(id: string): Promise<Game | null> {
    const db = await DatabaseConnection.getInstance();
    const row = await db.get("SELECT * FROM games WHERE id = ?", id);
    return this.toDomain(row, db);
  }

  async findAll(): Promise<Game[]> {
    const db = await DatabaseConnection.getInstance();
    const rows = await db.all("SELECT * FROM games");
    const games = await Promise.all(rows.map(row => this.toDomain(row, db)));
    return games.filter(game => game !== null) as Game[];
  }

  async findByPlayerId(playerId: string): Promise<Game[]> {
    const db = await DatabaseConnection.getInstance();
    const rows = await db.all(
      "SELECT g.* FROM games g JOIN game_players gp ON g.id = gp.game_id WHERE gp.player_id = ?",
      playerId
    );
    const games = await Promise.all(rows.map(row => this.toDomain(row, db)));
    return games.filter(game => game !== null) as Game[];
  }

  async findActiveByPlayerId(playerId: string): Promise<Game[]> {
    const db = await DatabaseConnection.getInstance();
    const rows = await db.all(
      "SELECT g.* FROM games g JOIN game_players gp ON g.id = gp.game_id WHERE gp.player_id = ? AND g.status != ?",
      playerId,
      GameStatus.FINISHED
    );
    const games = await Promise.all(rows.map(row => this.toDomain(row, db)));
    return games.filter(game => game !== null) as Game[];
  }

  async update(game: Game): Promise<Game> {
    const db = await DatabaseConnection.getInstance();
    await db.run("BEGIN TRANSACTION;");
    try {
        await db.run(
            "UPDATE games SET updated_at = ?, status = ?, winner_id = ?, metadata = ? WHERE id = ?",
            game.updatedAt.toISOString(),
            game.status,
            game.winner,
            game.metadata ? JSON.stringify(game.metadata) : null,
            game.id
        );

        // Update game_players table (remove old, insert new if changed)
        // This is a simple approach; more sophisticated logic might be needed for complex player updates.
        await db.run("DELETE FROM game_players WHERE game_id = ?", game.id);
        for (const playerId of game.players) {
            await db.run(
            "INSERT INTO game_players (game_id, player_id) VALUES (?, ?)",
            game.id,
            playerId
            );
        }

        // Update game_states table
        await db.run(
            "UPDATE game_states SET players = ?, ball = ?, last_update = ? WHERE game_id = ?",
            JSON.stringify(game.state.players),
            JSON.stringify(game.state.ball),
            game.state.lastUpdate.toISOString(),
            game.id
        );
        await db.run("COMMIT;");
    } catch (error) {
        await db.run("ROLLBACK;");
        console.error("Error updating game:", error);
        throw error;
    }
    return game;
  }

  async delete(id: string): Promise<boolean> {
    const db = await DatabaseConnection.getInstance();
    // Cascading deletes should handle game_players and game_states
    const result = await db.run("DELETE FROM games WHERE id = ?", id);
    return result.changes !== undefined && result.changes > 0;
  }
}
