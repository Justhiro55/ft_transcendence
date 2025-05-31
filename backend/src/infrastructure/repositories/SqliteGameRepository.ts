// [NOTE] This repository implementation is now deprecated and replaced by PrismaGameRepository.
// It is kept for reference purposes only and should not be used in new code.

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
    const playerIds = playerRows.map((p: any) => p.player_id);

    const stateRow = await db.get(
        "SELECT players, ball, last_update FROM game_states WHERE game_id = ?",
        row.id
    );

    let gameState: GameState | undefined;
    if (stateRow) {
        try {
            const players = JSON.parse(stateRow.players) as GamePlayer[];
            const ball = JSON.parse(stateRow.ball) as Ball;
            gameState = {
                players,
                ball,
                lastUpdate: new Date(stateRow.last_update),
            };
        } catch (error) {
            console.error(`Error parsing game state for game ${row.id}:`, error);
            gameState = {
                players: playerIds.map(id => ({ id: Number(id), score: 0 })),
                ball: { x: 50, y: 50, velocityX: 1, velocityY: 1 },
                lastUpdate: new Date(row.updated_at),
            };
        }
    } else {
        console.warn(`Game state not found for game ${row.id}, creating default.`);
        gameState = {
            players: playerIds.map(id => ({ id: Number(id), score: 0 })),
            ball: { x: 50, y: 50, velocityX: 1, velocityY: 1 },
            lastUpdate: new Date(row.updated_at),
        };
    }

    return {
      id: row.id,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      status: row.status as GameStatus,
      players: playerIds.map(id => Number(id)),
      winner: row.winner_id ? Number(row.winner_id) : undefined,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
      state: gameState,
    };
  }

  async create(game: Game): Promise<Game> {
    const db = await DatabaseConnection.getInstance();
    await db.run("BEGIN TRANSACTION;");
    try {
      await db.run(
        "INSERT INTO games (id, created_at, updated_at, status, type, winner_id, match_id, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        game.id,
        game.createdAt.toISOString(),
        game.updatedAt.toISOString(),
        game.status,
        game.metadata?.type || 'standard',
        game.winner,
        game.metadata?.matchId || null,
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

      const savedGame = await this.findById(game.id);
      if (!savedGame) {
        throw new Error(`Failed to retrieve game after creation: ${game.id}`);
      }
      return savedGame;
    } catch (error) {
      await db.run("ROLLBACK;");
      console.error("Error creating game:", error);
      throw error;
    }
  }

  async findById(id: string): Promise<Game | null> {
    const db = await DatabaseConnection.getInstance();
    const row = await db.get("SELECT * FROM games WHERE id = ?", id);
    return this.toDomain(row, db);
  }

  async findAll(): Promise<Game[]> {
    const db = await DatabaseConnection.getInstance();

    try {
      // 단일 쿼리로 모든 필요한 데이터를 조회
      const gameRows = await db.all(`
        SELECT
          g.*,
          GROUP_CONCAT(gp.player_id) as player_ids,
          gs.players as state_players,
          gs.ball as state_ball,
          gs.last_update as state_last_update
        FROM games g
        LEFT JOIN game_players gp ON g.id = gp.game_id
        LEFT JOIN game_states gs ON g.id = gs.game_id
        GROUP BY g.id
      `);

      const games: Game[] = [];

      for (const row of gameRows) {
        try {
          const playerIds = row.player_ids ?
            row.player_ids.split(',').map((id: string) => Number(id.trim())) : [];

          let gameState: GameState;
          if (row.state_players && row.state_ball) {
            try {
              const players = JSON.parse(row.state_players) as GamePlayer[];
              const ball = JSON.parse(row.state_ball) as Ball;
              gameState = {
                players,
                ball,
                lastUpdate: new Date(row.state_last_update),
              };
            } catch (parseError) {
              console.error(`Error parsing game state for game ${row.id}:`, parseError);
              gameState = {
                players: playerIds.map((id: number) => ({ id, score: 0 })),
                ball: { x: 50, y: 50, velocityX: 1, velocityY: 1 },
                lastUpdate: new Date(row.updated_at),
              };
            }
          } else {
            gameState = {
              players: playerIds.map((id: number) => ({ id, score: 0 })),
              ball: { x: 50, y: 50, velocityX: 1, velocityY: 1 },
              lastUpdate: new Date(row.updated_at),
            };
          }

          const game: Game = {
            id: row.id,
            createdAt: new Date(row.created_at),
            updatedAt: new Date(row.updated_at),
            status: row.status as GameStatus,
            players: playerIds,
            winner: row.winner_id ? Number(row.winner_id) : undefined,
            metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
            state: gameState,
          };

          games.push(game);
        } catch (error) {
          console.error(`Error processing game ${row.id}:`, error);
          // 개별 게임 처리 실패 시 해당 게임만 스킵하고 계속 진행
        }
      }

      return games;
    } catch (error) {
      console.error("Error in findAll:", error);
      throw error;
    }
  }

  async findByPlayerId(playerId: number): Promise<Game[]> {
    const db = await DatabaseConnection.getInstance();
    const rows = await db.all(
      "SELECT g.* FROM games g JOIN game_players gp ON g.id = gp.game_id WHERE gp.player_id = ?",
      playerId
    );
    const games = await Promise.all(rows.map(row => this.toDomain(row, db)));
    return games.filter(game => game !== null) as Game[];
  }

  async findActiveByPlayerId(playerId: number): Promise<Game[]> {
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
            "UPDATE games SET updated_at = ?, status = ?, type = ?, winner_id = ?, match_id = ?, metadata = ? WHERE id = ?",
            game.updatedAt.toISOString(),
            game.status,
            game.metadata?.type || 'standard',
            game.winner,
            game.metadata?.matchId || null,
            game.metadata ? JSON.stringify(game.metadata) : null,
            game.id
        );

        await db.run("DELETE FROM game_players WHERE game_id = ?", game.id);
        for (const playerId of game.players) {
            await db.run(
            "INSERT INTO game_players (game_id, player_id) VALUES (?, ?)",
            game.id,
            playerId
            );
        }

        const stateExists = await db.get(
            "SELECT 1 FROM game_states WHERE game_id = ?",
            game.id
        );

        if (stateExists) {
            await db.run(
                "UPDATE game_states SET players = ?, ball = ?, last_update = ? WHERE game_id = ?",
                JSON.stringify(game.state.players),
                JSON.stringify(game.state.ball),
                game.state.lastUpdate.toISOString(),
                game.id
            );
        } else {
            await db.run(
                "INSERT INTO game_states (game_id, players, ball, last_update) VALUES (?, ?, ?, ?)",
                game.id,
                JSON.stringify(game.state.players),
                JSON.stringify(game.state.ball),
                game.state.lastUpdate.toISOString()
            );
        }

        await db.run("COMMIT;");

        const updatedGame = await this.findById(game.id);
        if (!updatedGame) {
            throw new Error(`Failed to retrieve game after update: ${game.id}`);
        }
        return updatedGame;
    } catch (error) {
        await db.run("ROLLBACK;");
        console.error("Error updating game:", error);
        throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    const db = await DatabaseConnection.getInstance();
    await db.run("BEGIN TRANSACTION;");
    try {
      await db.run("DELETE FROM game_states WHERE game_id = ?", id);
      await db.run("DELETE FROM game_players WHERE game_id = ?", id);

      const result = await db.run("DELETE FROM games WHERE id = ?", id);
      await db.run("COMMIT;");
      return result.changes !== undefined && result.changes > 0;
    } catch (error) {
      await db.run("ROLLBACK;");
      console.error("Error deleting game:", error);
      throw error;
    }
  }
}
