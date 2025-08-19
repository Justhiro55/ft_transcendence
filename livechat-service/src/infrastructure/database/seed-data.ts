import { PrismaClient } from '../../generated/prisma/index.js';
import { Alias } from '../../domain/value-objects/Alias.js';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import { User, UserProps } from '../../domain/entities/User.js';
import bcrypt from 'bcrypt';

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    return;
  }

  const passwordHash = await bcrypt.hash('password', 10);

  const users: UserProps[] = [
    {
      email: 'user1@example.com',
      passwordHash,
      isTwoFactorEnabled: false,
      isRegisteredPassword: true,
      isConnectedWithGoogle: false,
    },
    {
      email: 'user2@example.com',
      passwordHash,
      isTwoFactorEnabled: false,
      isRegisteredPassword: true,
      isConnectedWithGoogle: false,
    }
  ];

  const createdUsers = [];
  for (const userProps of users) {
    const user = new User(userProps);

    const createdUser = await prisma.user.create({
      data: {
        email: user.email,
        passwordHash: user.passwordHash,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
        twoFactorSecret: user.twoFactorSecret || null,
        isRegisteredPassword: user.isRegisteredPassword,
        isConnectedWithGoogle: user.isConnectedWithGoogle,
      }
    });

    createdUsers.push(createdUser);
  }

  const tournament = await prisma.tournament.create({
    data: {
      name: 'Sample Tournament',
      status: 'registration',
      currentRound: 1
    }
  });

  for (let i = 0; i < createdUsers.length; i++) {
    const user = createdUsers[i];

    const playerProps: PlayerProps = {
      alias: new Alias(`player_${user.id}`),
      tournamentId: tournament.id,
      userId: user.id
    };

    const player = new Player(playerProps);

    await prisma.player.create({
      data: {
        alias: player.alias.getValue(),
        tournamentId: player.tournamentId,
        userId: player.userId
      }
    });
  }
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
