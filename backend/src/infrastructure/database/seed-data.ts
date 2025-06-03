import { PrismaClient } from '../../generated/prisma/index.js';
import { Alias } from '../../domain/value-objects/Alias.js';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import bcrypt from 'bcrypt';

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  console.log('Seeding database with initial data...');

  const count = await prisma.player.count();
  if (count > 0) {
    console.log('Database already has data, skipping seed');
    return;
  }

  const passwordHash = await bcrypt.hash('password', 10);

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

    await prisma.player.create({
      data: {
        alias: player.alias.getValue(),
        isTwoFactorEnabled: player.isTwoFactorEnabled,
        twoFactorSecret: player.twoFactorSecret || null,
        passwordHash: passwordHash
      }
    });
    console.log(`✅ Player created: ${player.alias.getValue()}`);
  }

  console.log('Database seeded successfully with 2 players');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const prisma = new PrismaClient();

  seedDatabase(prisma)
    .catch((e) => {
      console.error('Error seeding database:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
