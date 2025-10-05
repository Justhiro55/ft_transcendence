import { PrismaClient } from '../../generated/prisma/index.js';

export async function seedDatabase(_prisma: PrismaClient): Promise<void> {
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
