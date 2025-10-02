import { PrismaClient } from "../../generated/prisma/index.js";
import * as bcrypt from "bcrypt";

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  // Create system notification account
  const systemAccountEmail = process.env.SYSTEM_ACCOUNT_EMAIL || "system@pingpong.internal";
  const systemAccountPassword = process.env.SYSTEM_ACCOUNT_PASSWORD;
  const systemAccountDisplayName = process.env.SYSTEM_ACCOURT_DISPLAYNAME || "🏆 Pingpong運営";
  
  if (!systemAccountPassword) {
    throw new Error("SYSTEM_ACCOUNT_PASSWORD environment variable is required");
  }

  const existingSystemAccount = await prisma.user.findUnique({
    where: { email: systemAccountEmail },
  });

  if (!existingSystemAccount) {
    const passwordHash = await bcrypt.hash(systemAccountPassword, 10);

    await prisma.user.create({
      data: {
        email: systemAccountEmail,
        passwordHash: passwordHash,
        displayName: systemAccountDisplayName,
        avatar: "/images/system-avatar.png",
        isOnline: true,
        isRegisteredPassword: true,
        isConnectedWithGoogle: false,
      },
    });

    console.log("System notification account created with login capability");
  } else {
    // Update existing account to enable password login if needed
    if (!existingSystemAccount.isRegisteredPassword) {
      const passwordHash = await bcrypt.hash(systemAccountPassword, 10);
      
      await prisma.user.update({
        where: { email: systemAccountEmail },
        data: {
          passwordHash: passwordHash,
          displayName: systemAccountDisplayName,
          isRegisteredPassword: true,
        },
      });
      
    }
  }

  console.log("Database initialized - ready for user registration");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const prisma = new PrismaClient();

  seedDatabase(prisma)
    .catch((e) => {
      console.error("Error seeding database:", e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
