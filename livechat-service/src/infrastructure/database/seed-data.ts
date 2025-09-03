import { PrismaClient } from '../../generated/prisma/index.js';
import { Alias } from '../../domain/value-objects/Alias.js';

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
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
