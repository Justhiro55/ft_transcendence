import { TournamentRepository } from "../../application/ports/TournamentRepository.js";
import { Tournament, TournamentStatus, TournamentMatch } from "../../domain/entities/Tournament.js";
import { DatabaseConnection } from "../database/connection.js";
import { Database } from "sqlite";

export class SqliteTournamentRepository implements TournamentRepository {

  private async toDomain(row: any, db: Database): Promise<Tournament | null> {
    if (!row) return null;

    const playerRows = await db.all(
      "SELECT player_id FROM tournament_players WHERE tournament_id = ?",
      row.id
    );
    const playerIds = playerRows.map((p: any) => p.player_id.toString());

    const matchRows = await db.all(
      "SELECT * FROM tournament_matches WHERE tournament_id = ? ORDER BY round ASC",
      row.id
    );

    const matches: TournamentMatch[] = [];
    for (const matchRow of matchRows) {
        const matchPlayerRows = await db.all(
            "SELECT player_id FROM tournament_match_players WHERE match_id = ?",
            matchRow.id
        );
        const matchPlayerIds = matchPlayerRows.map((p: any) => p.player_id.toString());
        matches.push({
            id: matchRow.id,
            gameId: matchRow.game_id,
            round: matchRow.round,
            playerIds: matchPlayerIds,
            winnerId: matchRow.winner_id ? matchRow.winner_id.toString() : undefined,
            nextMatchId: matchRow.next_match_id,
        });
    }

    return {
      id: row.id,
      name: row.name,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      status: row.status as TournamentStatus,
      players: playerIds,
      matches: matches,
      currentRound: row.current_round,
      winnerId: row.winner_id ? row.winner_id.toString() : undefined,
      // Entity methods like startTournament, setMatchResult are not part of the stored data
      // but part of the entity's behavior. They won't be directly mapped here.
      // If these methods need to be callable on retrieved objects, the full entity class should be instantiated.
      startTournament: () => { throw new Error('Behavioral method not implemented on repository-retrieved object'); return false; },
      setMatchResult: () => { throw new Error('Behavioral method not implemented on repository-retrieved object'); return false; },
    };
  }

  async create(tournament: Tournament): Promise<Tournament> {
    const db = await DatabaseConnection.getInstance();
    await db.run("BEGIN TRANSACTION;");
    try {
      await db.run(
        "INSERT INTO tournaments (id, name, created_at, updated_at, status, current_round, winner_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
        tournament.id,
        tournament.name,
        tournament.createdAt.toISOString(),
        tournament.updatedAt.toISOString(),
        tournament.status,
        tournament.currentRound,
        tournament.winnerId
      );

      for (const playerId of tournament.players) {
        await db.run(
          "INSERT INTO tournament_players (tournament_id, player_id) VALUES (?, ?)",
          tournament.id,
          playerId
        );
      }

      for (const match of tournament.matches) {
        await db.run(
          "INSERT INTO tournament_matches (id, tournament_id, game_id, round, winner_id, next_match_id) VALUES (?, ?, ?, ?, ?, ?)",
          match.id,
          tournament.id,
          match.gameId,
          match.round,
          match.winnerId,
          match.nextMatchId
        );
        for (const playerId of match.playerIds) {
            await db.run(
                "INSERT INTO tournament_match_players (match_id, player_id) VALUES (?, ?)",
                match.id,
                playerId
            );
        }
      }
      await db.run("COMMIT;");
    } catch (error) {
      await db.run("ROLLBACK;");
      console.error("Error creating tournament:", error);
      throw error;
    }
    return tournament;
  }

  async findById(id: string): Promise<Tournament | null> {
    const db = await DatabaseConnection.getInstance();
    const row = await db.get("SELECT * FROM tournaments WHERE id = ?", id);
    return this.toDomain(row, db);
  }

  async findAll(): Promise<Tournament[]> {
    const db = await DatabaseConnection.getInstance();
    const rows = await db.all("SELECT * FROM tournaments");
    const tournaments = await Promise.all(rows.map(row => this.toDomain(row, db)));
    return tournaments.filter(t => t !== null) as Tournament[];
  }

  async findByStatus(status: string): Promise<Tournament[]> {
    const db = await DatabaseConnection.getInstance();
    const rows = await db.all("SELECT * FROM tournaments WHERE status = ?", status);
    const tournaments = await Promise.all(rows.map(row => this.toDomain(row, db)));
    return tournaments.filter(t => t !== null) as Tournament[];
  }

  async findByPlayerId(playerId: string): Promise<Tournament[]> {
    const db = await DatabaseConnection.getInstance();
    const rows = await db.all(
      "SELECT t.* FROM tournaments t JOIN tournament_players tp ON t.id = tp.tournament_id WHERE tp.player_id = ?",
      playerId
    );
    const tournaments = await Promise.all(rows.map(row => this.toDomain(row, db)));
    return tournaments.filter(t => t !== null) as Tournament[];
  }

  async update(tournament: Tournament): Promise<Tournament> {
    const db = await DatabaseConnection.getInstance();
    await db.run("BEGIN TRANSACTION;");
    try {
      await db.run(
        "UPDATE tournaments SET name = ?, updated_at = ?, status = ?, current_round = ?, winner_id = ? WHERE id = ?",
        tournament.name,
        tournament.updatedAt.toISOString(),
        tournament.status,
        tournament.currentRound,
        tournament.winnerId,
        tournament.id
      );

      // Update players (simple version: delete all and re-insert)
      await db.run("DELETE FROM tournament_players WHERE tournament_id = ?", tournament.id);
      for (const playerId of tournament.players) {
        await db.run(
          "INSERT INTO tournament_players (tournament_id, player_id) VALUES (?, ?)",
          tournament.id,
          playerId
        );
      }

      // Update matches (simple version: delete all and re-insert)
      // This is complex due to relations, a more granular update would be better for performance
      const existingMatchIds = (await db.all("SELECT id FROM tournament_matches WHERE tournament_id = ?", tournament.id)).map(m => m.id);
      for(const matchId of existingMatchIds){
        await db.run("DELETE FROM tournament_match_players WHERE match_id = ?", matchId);
      }
      await db.run("DELETE FROM tournament_matches WHERE tournament_id = ?", tournament.id);
      for (const match of tournament.matches) {
        await db.run(
          "INSERT INTO tournament_matches (id, tournament_id, game_id, round, winner_id, next_match_id) VALUES (?, ?, ?, ?, ?, ?)",
          match.id,
          tournament.id,
          match.gameId,
          match.round,
          match.winnerId,
          match.nextMatchId
        );
        for (const playerId of match.playerIds) {
            await db.run(
                "INSERT INTO tournament_match_players (match_id, player_id) VALUES (?, ?)",
                match.id,
                playerId
            );
        }
      }
      await db.run("COMMIT;");
    } catch (error) {
      await db.run("ROLLBACK;");
      console.error("Error updating tournament:", error);
      throw error;
    }
    return tournament;
  }

  async delete(id: string): Promise<boolean> {
    const db = await DatabaseConnection.getInstance();
    // Cascading deletes should handle related tables
    const result = await db.run("DELETE FROM tournaments WHERE id = ?", id);
    return result.changes !== undefined && result.changes > 0;
  }
}
