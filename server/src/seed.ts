import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('rvr@123', 10);
  
  const admin = await prisma.user.upsert({
    where: { username: 'rvradmin' },
    update: {},
    create: {
      username: 'rvradmin',
      email: 'admin@rvr.edu',
      password: adminPassword,
      firstName: 'RVR',
      lastName: 'Admin',
      role: 'ADMIN',
      isActive: true
    }
  });

  console.log('✅ Admin user created:', {
    username: admin.username,
    email: admin.email,
    role: admin.role
  });

  console.log('🎉 Seeding completed!');
  console.log('📝 Admin credentials:');
  console.log('   Username: rvradmin');
  console.log('   Password: rvr@123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });