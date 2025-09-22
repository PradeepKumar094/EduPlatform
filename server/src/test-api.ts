import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testTeacherAPI() {
  console.log('🧪 Testing Teacher API...');

  try {
    // Find a teacher user
    const teacher = await prisma.user.findFirst({
      where: { role: 'TEACHER' }
    });

    if (!teacher) {
      console.log('❌ No teacher found in database');
      return;
    }

    console.log(`✅ Found teacher: ${teacher.firstName} ${teacher.lastName} (${teacher.username})`);

    // Get teacher's courses
    const courseTeachers = await prisma.courseTeacher.findMany({
      where: { teacherId: teacher.id },
      include: {
        course: {
          include: {
            _count: {
              select: { lessons: true }
            }
          }
        },
        enrollments: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
                year: true,
                branch: true,
                section: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log(`📚 Teacher has ${courseTeachers.length} course assignments:`);

    courseTeachers.forEach((ct, index) => {
      console.log(`\n${index + 1}. Course: ${ct.course.title}`);
      console.log(`   Course ID: ${ct.course.id}`);
      console.log(`   CourseTeacher ID: ${ct.id}`);
      console.log(`   Students enrolled: ${ct.enrollments.length}`);
      
      ct.enrollments.forEach((enrollment, i) => {
        console.log(`     ${i + 1}. ${enrollment.user.firstName} ${enrollment.user.lastName} (${enrollment.user.username})`);
      });
    });

    // Test materials access
    console.log('\n🗂️  Testing materials...');
    const materials = await prisma.courseMaterial.findMany({
      where: {
        courseTeacher: {
          teacherId: teacher.id
        }
      },
      include: {
        courseTeacher: {
          include: {
            course: true
          }
        }
      }
    });

    console.log(`📄 Teacher has ${materials.length} materials uploaded`);
    materials.forEach((material, index) => {
      console.log(`  ${index + 1}. ${material.title} (${material.courseTeacher.course.title})`);
    });

  } catch (error) {
    console.error('❌ Error testing API:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testTeacherAPI();