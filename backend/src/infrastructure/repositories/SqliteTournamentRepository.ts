// [NOTE] This repository implementation is now deprecated and will be replaced by PrismaTournamentRepository.
// It is kept for reference purposes only and should not be used in new code.

import { TournamentRepository } from "../../application/ports/TournamentRepository.js";
import { Tournament, TournamentStatus, TournamentMatch, TournamentEntity, MatchStatus } from "../../domain/entities/Tournament.js";
import { DatabaseConnection } from "../database/connection.js";
import { Database } from "sqlite";

export class SqliteTournamentRepository implements TournamentRepository {

  private async toDomain(row: any, db: Database): Promise<Tournament | null> {
    if (!row) return null;

    const playerRows = await db.all(
      "SELECT player_id FROM tournament_players WHERE tournament_id = ?",
      row.id
    );
    const playerIds = playerRows.map((p: any) => p.player_id);

    const matchRows = await db.all(
      "SELECT * FROM tournament_matches WHERE tournament_id = ? ORDER BY round ASC",
      row.id
    );

    const matches: TournamentMatch[] = [];
    for (const matchRow of matchRows) {
        const playerIds: number[] = [];
        if (matchRow.player1_id) playerIds.push(matchRow.player1_id);
        if (matchRow.player2_id) playerIds.push(matchRow.player2_id);

        matches.push({
            id: matchRow.id,
            gameId: matchRow.game_id,
            round: matchRow.round,
            playerIds: playerIds,
            winnerId: matchRow.winner_id ? Number(matchRow.winner_id) : undefined,
            nextMatchId: matchRow.next_match_id,
            status: matchRow.status as MatchStatus
        });
    }

    const tempTournamentEntity = new TournamentEntity({ name: row.name });

    tempTournamentEntity.id = Number(row.id);
    tempTournamentEntity.createdAt = new Date(row.created_at);
    tempTournamentEntity.updatedAt = new Date(row.updated_at);
    tempTournamentEntity.status = row.status as TournamentStatus;
    tempTournamentEntity.players = playerIds.map(id => Number(id));
    tempTournamentEntity.matches = matches;
    tempTournamentEntity.currentRound = row.current_round;
    tempTournamentEntity.winnerId = row.winner_id ? Number(row.winner_id) : undefined;

    return tempTournamentEntity;
  }

  async create(tournament: Tournament): Promise<Tournament> {
    const db = await DatabaseConnection.getInstance();
    await db.run("BEGIN TRANSACTION;");
    try {
      // Ensure currentRound is at least 1 to satisfy database constraint
      const currentRound = Math.max(tournament.currentRound || 1, 1);

      const result = await db.run(
        "INSERT INTO tournaments (name, created_at, updated_at, status, current_round, winner_id) VALUES (?, ?, ?, ?, ?, ?)",
        tournament.name,
        tournament.createdAt.toISOString(),
        tournament.updatedAt.toISOString(),
        tournament.status,
        currentRound,
        tournament.winnerId
      );
      const tournamentId = result.lastID;
      if (tournamentId === undefined) throw new Error("Failed to create tournament, no ID returned");
      tournament.id = tournamentId;

      // Update the tournament's currentRound to match what was actually stored
      tournament.currentRound = currentRound;

      for (const playerId of tournament.players) {
        await db.run(
          "INSERT INTO tournament_players (tournament_id, player_id) VALUES (?, ?)",
          tournamentId,
          playerId
        );
      }

      for (const match of tournament.matches) {
        await db.run(
          "INSERT INTO tournament_matches (id, tournament_id, game_id, round, player1_id, player2_id, winner_id, next_match_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          match.id,
          tournamentId,
          match.gameId,
          match.round,
          match.playerIds[0] || null,
          match.playerIds[1] || null,
          match.winnerId,
          match.nextMatchId,
          match.status
        );
      }
      await db.run("COMMIT;");
    } catch (error) {
      await db.run("ROLLBACK;");
      console.error("Error creating tournament:", error);
      throw error;
    }
    return tournament;
  }

  async findById(id: number): Promise<Tournament | null> {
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

  async findByPlayerId(playerId: number): Promise<Tournament[]> {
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

      await db.run("DELETE FROM tournament_players WHERE tournament_id = ?", tournament.id);
      for (const playerId of tournament.players) {
        await db.run(
          "INSERT INTO tournament_players (tournament_id, player_id) VALUES (?, ?)",
          tournament.id,
          playerId
        );
      }

      const existingMatchIds = (await db.all("SELECT id FROM tournament_matches WHERE tournament_id = ?", tournament.id)).map(m => m.id);
      await db.run("DELETE FROM tournament_matches WHERE tournament_id = ?", tournament.id);
      for (const match of tournament.matches) {
        await db.run(
          "INSERT INTO tournament_matches (id, tournament_id, game_id, round, player1_id, player2_id, winner_id, next_match_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          match.id,
          tournament.id,
          match.gameId,
          match.round,
          match.playerIds[0] || null,
          match.playerIds[1] || null,
          match.winnerId,
          match.nextMatchId,
          match.status
        );
      }
      await db.run("COMMIT;");
    } catch (error) {
      await db.run("ROLLBACK;");
      console.error("Error updating tournament:", error);
      throw error;
    }
    return tournament;
  }

  async delete(id: number): Promise<boolean> {
    const db = await DatabaseConnection.getInstance();
    try {
      await db.run("BEGIN TRANSACTION;");

      // 1. 토너먼트 매치를 삭제합니다
      await db.run("DELETE FROM tournament_matches WHERE tournament_id = ?", id);

      // 2. 토너먼트 플레이어를 삭제합니다
      await db.run("DELETE FROM tournament_players WHERE tournament_id = ?", id);

      // 3. 마지막으로 토너먼트 자체를 삭제합니다
      const result = await db.run("DELETE FROM tournaments WHERE id = ?", id);

      await db.run("COMMIT;");
      return result.changes !== undefined && result.changes > 0;
    } catch (error) {
      await db.run("ROLLBACK;");
      console.error("Error deleting tournament:", error);
      throw error;
    }
  }
}
