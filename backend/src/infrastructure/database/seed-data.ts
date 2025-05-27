import sqlite3 from 'sqlite3';
import { Alias } from '../../domain/value-objects/Alias.js';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import { Database } from 'sqlite';

export async function seedDatabase(db: Database): Promise<void> {
  console.log('Seeding database with initial data...');

  const count = await db.get('SELECT COUNT(*) as count FROM players');
  if (count && count.count > 0) {
    console.log('Database already has data, skipping seed');
    return;
  }

  const players: PlayerProps[] = [
    {
      alias: new Alias('player1'),
      isTwoFactorEnabled: false
    },
    {
      alias: new Alias('player2'),
      isTwoFactorEnabled: false
    }
  ];

  for (const playerProps of players) {
    const player = new Player(playerProps);

    await db.run(
      'INSERT INTO players (alias, is_two_factor_enabled, two_factor_secret) VALUES (?, ?, ?)',
      player.alias.getValue(),
      player.isTwoFactorEnabled ? 1 : 0,
      player.twoFactorSecret || null
    );
  }

  console.log('Database seeded successfully with 2 players');
}
