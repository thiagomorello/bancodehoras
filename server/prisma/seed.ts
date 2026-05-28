import 'dotenv/config';
process.env.TZ = process.env.TZ || 'America/Sao_Paulo';

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@empresa.com').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'admin123';
  const adminName = process.env.SEED_ADMIN_NAME || 'Administrador';
  const adminHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      password: adminHash,
      name: adminName,
      role: 'ADMIN',
      active: true,
    },
    create: {
      email: adminEmail,
      name: adminName,
      password: adminHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'colab@empresa.com' },
    update: {},
    create: {
      email: 'colab@empresa.com',
      name: 'Colaborador Exemplo',
      password: await bcrypt.hash('colab123', 12),
      role: 'COLLABORATOR',
    },
  });

  const existingClients = await prisma.client.count();
  if (existingClients === 0) {
    await prisma.client.createMany({
      data: [{ name: 'Cliente A' }, { name: 'Cliente B' }],
    });
  }

  console.log('[seed] concluído.');
  console.log(`  admin: ${adminEmail} / ${adminPassword}`);
  console.log('  colab: colab@empresa.com / colab123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
