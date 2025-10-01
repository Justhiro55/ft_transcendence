import { PrismaClient } from '../../generated/prisma/index.js';
import { Alias } from '../../domain/value-objects/Alias.js';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import bcrypt from 'bcrypt';

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  const tournamentCount = await prisma.tournament.count();
  if (tournamentCount > 0) {
    return;
  }

  const tournament = await prisma.tournament.create({
    data: {
      name: 'Sample Tournament',
      status: 'registration',
      currentRound: 1,
      ownerId: null // owner_id is optional
    }
  });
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
