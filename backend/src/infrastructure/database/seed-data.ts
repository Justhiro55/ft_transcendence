import { PrismaClient } from '../../generated/prisma/index.js';
import { Alias } from '../../domain/value-objects/Alias.js';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import { User, UserProps } from '../../domain/entities/User.js';
import bcrypt from 'bcrypt';

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  console.log('Seeding database with initial data...');

  const userCount = await prisma.user.count();
  if (userCount > 0) {
    console.log('Database already has data, skipping seed');
    return;
  }

  const passwordHash = await bcrypt.hash('password', 10);

  const users: UserProps[] = [
    {
      email: 'user1@example.com',
      passwordHash,
      isTwoFactorEnabled: false
    },
    {
      email: 'user2@example.com',
      passwordHash,
      isTwoFactorEnabled: false
    }
  ];

  for (const userProps of users) {
    const user = new User(userProps);

    const createdUser = await prisma.user.create({
      data: {
        email: user.email,
        passwordHash: user.passwordHash,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
        twoFactorSecret: user.twoFactorSecret || null,
      }
    });

    const playersForUser: PlayerProps[] = [
      {
        alias: new Alias(`player_${createdUser.id}_1`),
        userId: createdUser.id
      },
      {
        alias: new Alias(`player_${createdUser.id}_2`),
        userId: createdUser.id
      }
    ];

    for (const playerProps of playersForUser) {
    const player = new Player(playerProps);

    await prisma.player.create({
      data: {
        alias: player.alias.getValue(),
          userId: player.userId
      }
    });
      console.log(`✅ Player created: ${player.alias.getValue()} for user ${createdUser.email}`);
    }

    console.log(`✅ User created: ${createdUser.email} with 2 players`);
  }

  console.log('Database seeded successfully with 2 users and 4 players');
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
