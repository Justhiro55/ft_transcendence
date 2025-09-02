import { PrismaClient } from '../../generated/prisma/index.js';

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  // No seed data - start with empty database
  // Only real users created through registration will be added
  console.log('Database initialized without test data - ready for real user registration');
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
