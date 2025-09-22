import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixEnrollments() {
  console.log('🔧 Fixing enrollments...');

  try {
    // Find all enrollments without courseTeacherId
    const orphanedEnrollments = await prisma.enrollment.findMany({
      where: {
        courseTeacherId: null
      },
      include: {
        course: {
          include: {
            courseTeachers: true
          }
        },
        user: {
          select: {
            firstName: true,
            lastName: true,
            username: true
          }
        }
      }
    });

    console.log(`Found ${orphanedEnrollments.length} enrollments without teacher assignment`);

    let fixed = 0;
    for (const enrollment of orphanedEnrollments) {
      if (enrollment.course.courseTeachers.length > 0) {
        // Assign to first available teacher
        await prisma.enrollment.update({
          where: { id: enrollment.id },
          data: {
            courseTeacherId: enrollment.course.courseTeachers[0].id
          }
        });
        
        console.log(`✅ Fixed enrollment for ${enrollment.user.firstName} ${enrollment.user.lastName} in ${enrollment.course.title}`);
        fixed++;
      } else {
        console.log(`⚠️  No teachers assigned to course: ${enrollment.course.title}`);
      }
    }

    console.log(`🎉 Fixed ${fixed} enrollments`);

    // Show current state
    const allEnrollments = await prisma.enrollment.findMany({
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            role: true
          }
        },
        course: {
          select: {
            title: true
          }
        },
        courseTeacher: {
          include: {
            teacher: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    console.log('\n📊 Current enrollment state:');
    allEnrollments.forEach(enrollment => {
      const teacher = enrollment.courseTeacher 
        ? `${enrollment.courseTeacher.teacher.firstName} ${enrollment.courseTeacher.teacher.lastName}`
        : 'No teacher assigned';
      
      console.log(`  ${enrollment.user.firstName} ${enrollment.user.lastName} -> ${enrollment.course.title} (Teacher: ${teacher})`);
    });

  } catch (error) {
    console.error('❌ Error fixing enrollments:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixEnrollments();