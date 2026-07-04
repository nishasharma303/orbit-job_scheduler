const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 12);

  const user = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: { name: 'Admin User', email: 'admin@example.com', passwordHash },
  });

  const org = await prisma.organization.create({
    data: {
      name: 'Acme Inc',
      slug: 'acme-inc-' + Date.now(),
      members: { create: { userId: user.id, role: 'ADMIN' } },
    },
  });

  const project = await prisma.project.create({
    data: { name: 'Core Platform', description: 'Primary backend services', organizationId: org.id },
  });

  const retryPolicy = await prisma.retryPolicy.create({
    data: { name: 'default-exponential', strategy: 'EXPONENTIAL', maxAttempts: 4, baseDelayMs: 3000 },
  });

  const queue = await prisma.queue.create({
    data: {
      name: 'email-notifications',
      description: 'Sends transactional emails',
      priority: 5,
      concurrencyLimit: 3,
      projectId: project.id,
      retryPolicyId: retryPolicy.id,
    },
  });

  await prisma.job.createMany({
    data: [
      {
        name: 'welcome-email',
        type: 'IMMEDIATE',
        status: 'QUEUED',
        payload: { to: 'user@example.com', template: 'welcome' },
        executionTimeMs: 1500,
        queueId: queue.id,
      },
      {
        name: 'flaky-webhook',
        type: 'IMMEDIATE',
        status: 'QUEUED',
        payload: { url: 'https://example.com/webhook' },
        executionTimeMs: 800,
        simulateFailure: true,
        maxAttempts: 3,
        queueId: queue.id,
      },
    ],
  });

  console.log('Seed complete. Login with admin@example.com / Password123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
