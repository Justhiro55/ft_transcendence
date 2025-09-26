import { PrismaClient } from '../../generated/prisma/index.js';
import * as bcrypt from 'bcrypt';

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  // Create system notification account
  const systemAccountEmail = 'system@pingpong.internal';
  const existingSystemAccount = await prisma.user.findUnique({
    where: { email: systemAccountEmail }
  });

  if (!existingSystemAccount) {
    // Generate a random complex password that won't be used for login
    const randomPassword = Array.from({ length: 32 }, () => 
      Math.random().toString(36).charAt(2)).join('');
    const passwordHash = await bcrypt.hash(randomPassword, 10);

    await prisma.user.create({
      data: {
        id: 1, // Reserve ID 1 for system account
        email: systemAccountEmail,
        passwordHash: passwordHash,
        displayName: '🏆 Pingpong運営',
        avatar: '/images/system-avatar.png', // You can add a system avatar image
        isOnline: true, // Always shown as online
        isRegisteredPassword: false, // Cannot login with password
        isConnectedWithGoogle: false
      }
    });

    console.log('System notification account created');
  } else {
    console.log('System notification account already exists');
  }

  console.log('Database initialized - ready for user registration');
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
