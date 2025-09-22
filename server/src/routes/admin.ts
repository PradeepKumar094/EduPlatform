import express from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import xlsx from 'xlsx';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Configure multer for file uploads
const upload = multer({ dest: 'uploads/' });

// Get all users (admin only)
router.get('/users', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { role, search, page = 1, limit = 50 } = req.query;
    
    const where: any = {};
    if (role && role !== 'ALL') {
      where.role = role;
    }
    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
        { username: { contains: search as string, mode: 'insensitive' } }
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        studentId: true,
        year: true,
        branch: true,
        section: true,
        employeeId: true,
        department: true,
        subjects: true,
        designation: true,
        createdAt: true
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' }
    });

    const total = await prisma.user.count({ where });

    res.json({
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create single user (admin only)
router.post('/users', authenticateToken, requireRole(['ADMIN']), async (req: AuthRequest, res) => {
  try {
    const userData = req.body;
    
    // Check if username or email already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: userData.email },
          { username: userData.username }
        ]
      }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(userData.password, 10);

    // Handle subjects field for teachers
    if (userData.subjects && typeof userData.subjects === 'string') {
      userData.subjects = JSON.stringify(userData.subjects.split(',').map((s: string) => s.trim()));
    }

    // Handle experience field conversion
    if (userData.experience && typeof userData.experience === 'string') {
      userData.experience = parseInt(userData.experience) || null;
    }

    const user = await prisma.user.create({
      data: {
        ...userData,
        password: hashedPassword,
        createdBy: req.user!.id
      },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true
      }
    });

    res.status(201).json(user);
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bulk upload users via Excel
router.post('/users/bulk-upload', authenticateToken, requireRole(['ADMIN']), upload.single('file'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    const results = {
      success: 0,
      failed: 0,
      errors: [] as string[]
    };

    for (const row of data as any[]) {
      try {
        // Validate required fields
        if (!row.username || !row.email || !row.firstName || !row.lastName || !row.role) {
          results.failed++;
          results.errors.push(`Row missing required fields: ${JSON.stringify(row)}`);
          continue;
        }

        // Check if user already exists
        const existingUser = await prisma.user.findFirst({
          where: {
            OR: [
              { email: row.email },
              { username: row.username }
            ]
          }
        });

        if (existingUser) {
          results.failed++;
          results.errors.push(`User already exists: ${row.username} / ${row.email}`);
          continue;
        }

        // Generate default password if not provided
        const password = row.password || `${row.username}@123`;
        const hashedPassword = await bcrypt.hash(password, 10);

        // Auto-populate IDs based on role and username
        const userData: any = {
          username: row.username,
          email: row.email,
          password: hashedPassword,
          firstName: row.firstName,
          lastName: row.lastName,
          role: row.role.toUpperCase(),
          phoneNumber: row.phoneNumber || null,
          createdBy: req.user!.id
        };

        // For students: username = studentId = rollNumber
        if (row.role.toUpperCase() === 'STUDENT') {
          userData.studentId = row.username;
          userData.rollNumber = row.username;
          userData.year = row.year || null;
          userData.branch = row.branch || null;
          userData.section = row.section || null;
          userData.parentContact = row.parentContact || null;
        }

        // For teachers: username = employeeId
        if (row.role.toUpperCase() === 'TEACHER') {
          userData.employeeId = row.username;
          userData.department = row.department || null;
          userData.subjects = row.subjects ? JSON.stringify(row.subjects.split(',').map((s: string) => s.trim())) : null;
          userData.designation = row.designation || null;
          userData.experience = row.experience ? parseInt(row.experience) : null;
        }

        // Create user
        await prisma.user.create({
          data: userData
        });

        results.success++;
      } catch (error) {
        results.failed++;
        results.errors.push(`Error creating user ${row.username}: ${error}`);
      }
    }

    res.json(results);
  } catch (error) {
    console.error('Bulk upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user (admin only)
router.put('/users/:id', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove password from update data if empty
    if (updateData.password && updateData.password.trim() === '') {
      delete updateData.password;
    } else if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true
      }
    });

    res.json(user);
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Toggle user active status
router.patch('/users/:id/toggle-status', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: { isActive: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true
      }
    });

    res.json(updatedUser);
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete user (admin only)
router.delete('/users/:id', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.user.delete({
      where: { id }
    });

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get dashboard stats (admin only)
router.get('/dashboard-stats', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalTeachers,
      totalCourses,
      activeUsers,
      recentUsers
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: 'TEACHER' } }),
      prisma.course.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          role: true,
          createdAt: true
        }
      })
    ]);

    res.json({
      totalUsers,
      totalStudents,
      totalTeachers,
      totalCourses,
      activeUsers,
      recentUsers
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Course Management Routes

// Get all courses (admin only)
router.get('/courses', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      include: {
        courseTeachers: {
          include: {
            teacher: {
              select: {
                firstName: true,
                lastName: true,
                employeeId: true
              }
            },
            _count: {
              select: {
                enrollments: true
              }
            }
          }
        },
        _count: {
          select: {
            enrollments: true,
            lessons: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(courses);
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create course (admin only)
router.post('/courses', authenticateToken, requireRole(['ADMIN']), async (req: AuthRequest, res) => {
  try {
    const courseData = req.body;

    const course = await prisma.course.create({
      data: courseData,
      include: {
        courseTeachers: {
          include: {
            teacher: {
              select: {
                firstName: true,
                lastName: true,
                employeeId: true
              }
            }
          }
        },
        _count: {
          select: {
            enrollments: true,
            lessons: true
          }
        }
      }
    });

    res.status(201).json(course);
  } catch (error) {
    console.error('Create course error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Assign teacher to course (admin only)
router.post('/courses/:id/assign-teacher', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { id } = req.params;
    const { teacherId } = req.body;

    // Verify teacher exists and is actually a teacher
    const teacher = await prisma.user.findFirst({
      where: {
        id: teacherId,
        role: 'TEACHER',
        isActive: true
      }
    });

    if (!teacher) {
      return res.status(400).json({ error: 'Invalid teacher selected' });
    }

    // Check if teacher is already assigned to this course
    const existingAssignment = await prisma.courseTeacher.findUnique({
      where: {
        courseId_teacherId: {
          courseId: id,
          teacherId: teacherId
        }
      }
    });

    if (existingAssignment) {
      return res.status(400).json({ error: 'Teacher is already assigned to this course' });
    }

    // Create course-teacher assignment
    const courseTeacher = await prisma.courseTeacher.create({
      data: {
        courseId: id,
        teacherId: teacherId
      },
      include: {
        teacher: {
          select: {
            firstName: true,
            lastName: true,
            employeeId: true
          }
        },
        course: {
          select: {
            title: true
          }
        }
      }
    });

    res.json(courseTeacher);
  } catch (error) {
    console.error('Assign teacher error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove teacher from course (admin only)
router.delete('/courses/:courseId/teachers/:teacherId', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { courseId, teacherId } = req.params;

    await prisma.courseTeacher.delete({
      where: {
        courseId_teacherId: {
          courseId: courseId,
          teacherId: teacherId
        }
      }
    });

    res.json({ message: 'Teacher removed from course successfully' });
  } catch (error) {
    console.error('Remove teacher error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Assign students to course under specific teacher (admin only)
router.post('/courses/:courseId/teachers/:courseTeacherId/assign-students', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { courseId, courseTeacherId } = req.params;
    const { studentIds } = req.body;

    // Verify course-teacher assignment exists
    const courseTeacher = await prisma.courseTeacher.findUnique({
      where: { 
        id: courseTeacherId 
      },
      include: {
        course: true,
        teacher: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      }
    });

    if (!courseTeacher || courseTeacher.courseId !== courseId) {
      return res.status(404).json({ error: 'Invalid course-teacher assignment' });
    }

    // Create enrollments for students under this teacher
    const enrollments = await Promise.all(
      studentIds.map(async (studentId: string) => {
        try {
          return await prisma.enrollment.create({
            data: {
              userId: studentId,
              courseId: courseId,
              courseTeacherId: courseTeacherId
            }
          });
        } catch (error) {
          // Skip if already enrolled
          return null;
        }
      })
    );

    const successfulEnrollments = enrollments.filter(e => e !== null);

    res.json({
      message: `Successfully enrolled ${successfulEnrollments.length} students under this teacher`,
      enrollments: successfulEnrollments
    });
  } catch (error) {
    console.error('Assign students error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get course teachers and their students (admin only)
router.get('/courses/:id/teachers', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { id } = req.params;

    const courseTeachers = await prisma.courseTeacher.findMany({
      where: { courseId: id },
      include: {
        teacher: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true
          }
        },
        enrollments: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true,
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

    res.json(courseTeachers);
  } catch (error) {
    console.error('Get course teachers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove student from course (admin only)
router.delete('/courses/:courseId/students/:studentId', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { courseId, studentId } = req.params;

    await prisma.enrollment.delete({
      where: {
        userId_courseId: {
          userId: studentId,
          courseId: courseId
        }
      }
    });

    res.json({ message: 'Student removed from course successfully' });
  } catch (error) {
    console.error('Remove student error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get teacher's courses (for teacher dashboard)
router.get('/teacher/courses', authenticateToken, requireRole(['TEACHER']), async (req: AuthRequest, res) => {
  try {
    const courseTeachers = await prisma.courseTeacher.findMany({
      where: { teacherId: req.user!.id },
      include: {
        course: {
          include: {
            _count: {
              select: {
                lessons: true
              }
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

    res.json(courseTeachers);
  } catch (error) {
    console.error('Get teacher courses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete course (admin only)
router.delete('/courses/:id', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
  try {
    const { id } = req.params;

    // Delete course (this will cascade delete related records)
    await prisma.course.delete({
      where: { id }
    });

    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;