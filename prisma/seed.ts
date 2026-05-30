import 'dotenv/config';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { messageTemplates } from './seeders/message-templates.seed';
import { PrismaClient } from '@prisma/client';

const connectionString = `${process.env.DB_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  // Seed roles
  const administratorRole = await prisma.role.upsert({
    where: { name: 'administrator' },
    update: {},
    create: {
      name: 'administrator',
      description: 'Administrator role with full system access',
      permissions: ['system:manage'],
      type: 'superadmin',
      is_system: true,
      is_default: true,
    },
  });

  // Seed message templates
  console.log('Seeding message templates...');
  for (const template of messageTemplates) {
    await prisma.messageTemplate.upsert({
      where: {
        unique_template_type_channel: {
          type: template.type as any,
          channel: template.channel as any,
        },
      },
      update: {
        subject: template.subject,
        content: template.content,
        variables: template.variables,
        is_active: template.is_active,
      },
      create: {
        type: template.type as any,
        channel: template.channel as any,
        subject: template.subject,
        content: template.content,
        variables: template.variables,
        is_active: template.is_active,
      },
    });
  }

  console.log(`Seeded ${messageTemplates.length} message templates`);

  // Seed app settings
  const appSettings = await prisma.appSettings.upsert({
    where: { id: 'GLOBAL' },
    update: {},
    create: {
      id: 'GLOBAL',
      app_name: 'Londrin',
      default_branch_radius_km: 20,
      max_branches_per_merchant: 10,
      max_staff_per_branch: 1,
      platform_fee_percentage: 0.05,
      order_auto_cancel_minutes: 10,
      default_open_time: '08:00',
      default_close_time: '20:00',
    },
  });
  console.log('Created app settings:', appSettings);

  console.log('Seeding completed successfully');
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
