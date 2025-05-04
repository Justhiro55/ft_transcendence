import sqlite3 from 'sqlite3';
import { Alias } from '../../domain/value-objects/Alias.js';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import { Database } from 'sqlite';

export async function seedDatabase(db: Database): Promise<void> {
  console.log('Seeding database with initial data...');

  // Check if players table is empty
  const count = await db.get('SELECT COUNT(*) as count FROM players');
  if (count && count.count > 0) {
    console.log('Database already has data, skipping seed');
    return;
  }

  // Create dummy players
  const players: PlayerProps[] = [
    {
      alias: new Alias('player1'),
      isTwoFactorEnabled: false
    },
    {
      alias: new Alias('player2'),
      isTwoFactorEnabled: false
    },
    {
      alias: new Alias('player3'),
      isTwoFactorEnabled: true,
      twoFactorSecret: 'DUMMY2FASECRET'
    },
    {
      alias: new Alias('gamer42'),
      isTwoFactorEnabled: false
    },
    {
      alias: new Alias('pong_master'),
      isTwoFactorEnabled: true,
      twoFactorSecret: 'MASTERSECRET'
    },
    {
      alias: new Alias('pingchampion'),
      isTwoFactorEnabled: false
    },
    {
      alias: new Alias('paddle_pro'),
      isTwoFactorEnabled: false
    },
    {
      alias: new Alias('ball_wizard'),
      isTwoFactorEnabled: true,
      twoFactorSecret: 'WIZARDSECRET'
    },
    {
      alias: new Alias('game_king'),
      isTwoFactorEnabled: false
    },
    {
      alias: new Alias('transcendence'),
      isTwoFactorEnabled: false
    }
  ];

  // Insert players into database
  for (const playerProps of players) {
    const player = new Player(playerProps);

    await db.run(
      'INSERT INTO players (alias, is_two_factor_enabled, two_factor_secret) VALUES (?, ?, ?)',
      player.alias.getValue(),
      player.isTwoFactorEnabled ? 1 : 0,
      player.twoFactorSecret || null
    );
  }

  console.log('Database seeded successfully with 10 players');
}
