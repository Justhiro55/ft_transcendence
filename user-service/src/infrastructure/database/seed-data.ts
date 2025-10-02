import { PrismaClient } from "../../generated/prisma/index.js";
import * as bcrypt from "bcrypt";

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  // Create system notification account
  const systemAccountEmail = process.env.SYSTEM_ACCOUNT_EMAIL || "system@pingpong.internal";
  const systemAccountPassword = process.env.SYSTEM_ACCOUNT_PASSWORD;
  
  if (!systemAccountPassword) {
    throw new Error("SYSTEM_ACCOUNT_PASSWORD environment variable is required");
  }

  const existingSystemAccount = await prisma.user.findUnique({
    where: { email: systemAccountEmail },
  });

  if (!existingSystemAccount) {
    // Use the password from environment variables for login capability
    const passwordHash = await bcrypt.hash(systemAccountPassword, 10);

    await prisma.user.create({
      data: {
        email: systemAccountEmail,
        passwordHash: passwordHash,
        displayName: "🏆 Pingpong運営",
        avatar: "/images/system-avatar.png", // You can add a system avatar image
        isOnline: true, // Always shown as online
        isRegisteredPassword: true, // Enable password login for JWT authentication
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
          isRegisteredPassword: true,
        },
      });
      
      console.log("System notification account updated to enable password login");
    } else {
      console.log("System notification account already exists with login capability");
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
