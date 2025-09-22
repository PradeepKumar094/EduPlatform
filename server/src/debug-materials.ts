import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function debugMaterials() {
  console.log('🔍 Debugging Materials System...\n');

  try {
    // 1. Check all users
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true
      }
    });

    console.log('👥 Users in system:');
    users.forEach(user => {
      console.log(`  ${user.role}: ${user.firstName} ${user.lastName} (${user.username}) - ID: ${user.id}`);
    });

    // 2. Check all courses
    const courses = await prisma.course.findMany({
      include: {
        courseTeachers: {
          include: {
            teacher: {
              select: { firstName: true, lastName: true }
            }
          }
        }
      }
    });

    console.log('\n📚 Courses in system:');
    courses.forEach(course => {
      console.log(`  ${course.title} (ID: ${course.id})`);
      course.courseTeachers.forEach(ct => {
        console.log(`    Teacher: ${ct.teacher.firstName} ${ct.teacher.lastName} (CourseTeacher ID: ${ct.id})`);
      });
    });

    // 3. Check all enrollments
    const enrollments = await prisma.enrollment.findMany({
      include: {
        user: {
          select: { firstName: true, lastName: true, role: true }
        },
        course: {
          select: { title: true }
        },
        courseTeacher: {
          include: {
            teacher: {
              select: { firstName: true, lastName: true }
            }
          }
        }
      }
    });

    console.log('\n📝 Enrollments:');
    enrollments.forEach(enrollment => {
      const teacher = enrollment.courseTeacher 
        ? `${enrollment.courseTeacher.teacher.firstName} ${enrollment.courseTeacher.teacher.lastName}`
        : 'No teacher assigned';
      console.log(`  ${enrollment.user.firstName} ${enrollment.user.lastName} -> ${enrollment.course.title} (Teacher: ${teacher})`);
    });

    // 4. Check all materials
    const materials = await prisma.courseMaterial.findMany({
      include: {
        uploadedBy: {
          select: { firstName: true, lastName: true }
        },
        courseTeacher: {
          include: {
            course: {
              select: { title: true }
            },
            teacher: {
              select: { firstName: true, lastName: true }
            }
          }
        }
      }
    });

    console.log('\n📄 Materials uploaded:');
    if (materials.length === 0) {
      console.log('  No materials found!');
    } else {
      materials.forEach(material => {
        console.log(`  "${material.title}" by ${material.uploadedBy.firstName} ${material.uploadedBy.lastName}`);
        console.log(`    Course: ${material.courseTeacher.course.title}`);
        console.log(`    Teacher: ${material.courseTeacher.teacher.firstName} ${material.courseTeacher.teacher.lastName}`);
        console.log(`    File: ${material.originalName} (${material.fileSize} bytes)`);
        console.log(`    CourseTeacher ID: ${material.courseTeacherId}`);
      });
    }

    // 5. Test specific student access
    const student = users.find(u => u.role === 'STUDENT');
    if (student && courses.length > 0) {
      console.log(`\n🧪 Testing access for student: ${student.firstName} ${student.lastName}`);
      
      const studentEnrollment = enrollments.find(e => e.user.firstName === student.firstName);
      if (studentEnrollment) {
        console.log(`  Student is enrolled in: ${studentEnrollment.course.title}`);
        
        // Find materials for this course
        const courseMaterials = materials.filter(m => 
          m.courseTeacher.course.title === studentEnrollment.course.title
        );
        
        console.log(`  Materials available: ${courseMaterials.length}`);
        courseMaterials.forEach(material => {
          console.log(`    - ${material.title}`);
        });
      } else {
        console.log('  Student is not enrolled in any courses!');
      }
    }

  } catch (error) {
    console.error('❌ Error debugging materials:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugMaterials();