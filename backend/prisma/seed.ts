import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';
import 'dotenv/config';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? 'admin@example.com').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? 'admin123';

  if (!email) {
    throw new Error('ADMIN_EMAIL is required');
  }

  if (password.length < 3) {
    throw new Error('ADMIN_PASSWORD must be at least 3 characters');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: {
      nickname: null,
      passwordHash,
      role: Role.ADMIN
    },
    create: {
      email,
      nickname: null,
      passwordHash,
      role: Role.ADMIN
    }
  });

  console.log(`Seeded admin account: ${email}`);
}

main()
  .catch(error => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
