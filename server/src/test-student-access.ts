import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testStudentAccess() {
  console.log('🧪 Testing Student Material Access...\n');

  try {
    // Get student and course data
    const student = await prisma.user.findFirst({
      where: { role: 'STUDENT' }
    });

    const course = await prisma.course.findFirst({
      include: {
        courseTeachers: true
      }
    });

    if (!student || !course) {
      console.log('❌ Missing student or course data');
      return;
    }

    console.log(`Student: ${student.firstName} ${student.lastName} (${student.username})`);
    console.log(`Course: ${course.title} (${course.id})`);

    // Check enrollment
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId: student.id,
        courseId: course.id
      }
    });

    console.log('Enrollment:', enrollment ? 'EXISTS' : 'MISSING');

    if (!enrollment) {
      console.log('🔧 Creating enrollment...');
      await prisma.enrollment.create({
        data: {
          userId: student.id,
          courseId: course.id,
          courseTeacherId: course.courseTeachers[0]?.id || null
        }
      });
      console.log('✅ Enrollment created');
    }

    // Check materials
    const materials = await prisma.courseMaterial.findMany({
      where: {
        courseTeacher: {
          courseId: course.id
        }
      }
    });

    console.log(`Materials in course: ${materials.length}`);

    // Test API access (simulate)
    console.log('\n🌐 Testing API access simulation...');
    
    // Simulate the materials API logic
    const hasAccess = await prisma.$transaction(async (tx) => {
      const enrollment = await tx.enrollment.findFirst({
        where: {
          userId: student.id,
          courseId: course.id
        }
      });
      return !!enrollment;
    });

    console.log('API Access:', hasAccess ? 'ALLOWED' : 'DENIED');

    if (hasAccess) {
      const apiMaterials = await prisma.courseMaterial.findMany({
        where: {
          courseTeacher: {
            courseId: course.id
          }
        },
        include: {
          uploadedBy: {
            select: {
              firstName: true,
              lastName: true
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
        },
        orderBy: { createdAt: 'desc' }
      });

      console.log(`API would return ${apiMaterials.length} materials:`);
      apiMaterials.forEach(material => {
        console.log(`  - ${material.title} (${material.originalName})`);
      });
    }

  } catch (error) {
    console.error('❌ Error testing student access:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testStudentAccess();