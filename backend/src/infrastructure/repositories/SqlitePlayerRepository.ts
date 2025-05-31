// [NOTE] This repository implementation is now deprecated and replaced by PrismaPlayerRepository.
// It is kept for reference purposes only and should not be used in new code.

import { PlayerRepository } from '../../application/ports/PlayerRepository.js';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import { Alias } from '../../domain/value-objects/Alias.js';
import { DatabaseConnection } from '../database/connection.js';
import { Database } from 'sqlite';

export class SqlitePlayerRepository implements PlayerRepository {
  async findById(id: number): Promise<Player | null> {
    const db = await DatabaseConnection.getInstance();

    const row = await db.get(
      'SELECT id, alias, password_hash, is_two_factor_enabled, two_factor_secret FROM players WHERE id = ?',
      id
    );

    if (!row) {
      return null;
    }

    const props: PlayerProps = {
      id: row.id,
      alias: new Alias(row.alias),
      passwordHash: row.password_hash || undefined,
      isTwoFactorEnabled: !!row.is_two_factor_enabled,
      twoFactorSecret: row.two_factor_secret || undefined
    };

    return new Player(props);
  }

  async findByAlias(alias: Alias): Promise<Player | null> {
    const db = await DatabaseConnection.getInstance();

    const row = await db.get(
      'SELECT id, alias, password_hash, is_two_factor_enabled, two_factor_secret FROM players WHERE alias = ?',
      alias.getValue()
    );

    if (!row) {
      return null;
    }

    const props: PlayerProps = {
      id: row.id,
      alias: new Alias(row.alias),
      passwordHash: row.password_hash || undefined,
      isTwoFactorEnabled: !!row.is_two_factor_enabled,
      twoFactorSecret: row.two_factor_secret || undefined
    };

    return new Player(props);
  }

  async findAll(): Promise<Player[]> {
    const db = await DatabaseConnection.getInstance();

    const rows = await db.all(
      'SELECT id, alias, password_hash, is_two_factor_enabled, two_factor_secret FROM players'
    );

    return rows.map(row => {
      const props: PlayerProps = {
        id: row.id,
        alias: new Alias(row.alias),
        passwordHash: row.password_hash || undefined,
        isTwoFactorEnabled: !!row.is_two_factor_enabled,
        twoFactorSecret: row.two_factor_secret || undefined
      };

      return new Player(props);
    });
  }

  async save(player: Player): Promise<void> {
    const db = await DatabaseConnection.getInstance();
    const now = new Date().toISOString();

    if (player.id) {
      await db.run(
        `UPDATE players SET
          alias = ?,
          password_hash = ?,
          is_two_factor_enabled = ?,
          two_factor_secret = ?,
          updated_at = ?
         WHERE id = ?`,
        player.alias.getValue(),
        player.passwordHash,
        player.isTwoFactorEnabled ? 1 : 0,
        player.twoFactorSecret,
        now,
        player.id
      );
    } else {
      const result = await db.run(
        `INSERT INTO players (alias, password_hash, is_two_factor_enabled, two_factor_secret, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        player.alias.getValue(),
        player.passwordHash,
        player.isTwoFactorEnabled ? 1 : 0,
        player.twoFactorSecret,
        now,
        now
      );

      (player as any).props.id = result.lastID;
    }
  }

  async delete(id: number): Promise<void> {
    const db = await DatabaseConnection.getInstance();
    await db.run('DELETE FROM players WHERE id = ?', id);
  }
}
