import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Get all courses (public)
router.get('/', async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: { isPublished: true },
      include: {
        courseTeachers: {
          include: {
            teacher: {
              select: { firstName: true, lastName: true }
            }
          }
        },
        _count: {
          select: { enrollments: true, lessons: true }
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

// Get course by ID
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    
    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        courseTeachers: {
          include: {
            teacher: {
              select: { firstName: true, lastName: true }
            }
          }
        },
        lessons: {
          orderBy: { order: 'asc' }
        },
        assignments: {
          orderBy: { createdAt: 'desc' }
        },
        enrollments: {
          where: { userId: req.user!.id }
        }
      }
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json(course);
  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});



// Enroll in course
router.post('/:id/enroll', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { courseTeacherId } = req.body; // Optional: specific teacher

    // Check if already enrolled
    const existingEnrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: req.user!.id,
          courseId: id
        }
      }
    });

    if (existingEnrollment) {
      return res.status(400).json({ error: 'Already enrolled in this course' });
    }

    // If no specific teacher provided, assign to first available teacher
    let finalCourseTeacherId = courseTeacherId;
    if (!finalCourseTeacherId) {
      const firstTeacher = await prisma.courseTeacher.findFirst({
        where: { courseId: id }
      });
      finalCourseTeacherId = firstTeacher?.id || null;
    }

    const enrollment = await prisma.enrollment.create({
      data: {
        userId: req.user!.id,
        courseId: id,
        courseTeacherId: finalCourseTeacherId
      }
    });

    res.status(201).json(enrollment);
  } catch (error) {
    console.error('Enroll error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's enrolled courses
router.get('/my/enrolled', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: req.user!.id },
      include: {
        course: {
          include: {
            courseTeachers: {
              include: {
                teacher: {
                  select: { firstName: true, lastName: true }
                }
              }
            },
            _count: {
              select: { lessons: true }
            }
          }
        },
        courseTeacher: {
          include: {
            teacher: {
              select: { firstName: true, lastName: true }
            }
          }
        }
      },
      orderBy: { enrolledAt: 'desc' }
    });

    res.json(enrollments);
  } catch (error) {
    console.error('Get enrolled courses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get teacher's assigned courses
router.get('/my/teaching', authenticateToken, requireRole(['TEACHER']), async (req: AuthRequest, res) => {
  try {
    const courseTeachers = await prisma.courseTeacher.findMany({
      where: { teacherId: req.user!.id },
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

    res.json(courseTeachers);
  } catch (error) {
    console.error('Get teaching courses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Debug endpoint to check enrollments
router.get('/debug/enrollments', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const enrollments = await prisma.enrollment.findMany({
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true
          }
        },
        course: {
          select: {
            id: true,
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

    res.json(enrollments);
  } catch (error) {
    console.error('Debug enrollments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fix enrollments without courseTeacherId (admin only)
router.post('/fix-enrollments', authenticateToken, requireRole(['ADMIN']), async (req: AuthRequest, res) => {
  try {
    // Find enrollments without courseTeacherId
    const orphanedEnrollments = await prisma.enrollment.findMany({
      where: {
        courseTeacherId: null
      },
      include: {
        course: {
          include: {
            courseTeachers: true
          }
        }
      }
    });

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
        fixed++;
      }
    }

    res.json({ 
      message: `Fixed ${fixed} enrollments`,
      totalOrphaned: orphanedEnrollments.length
    });
  } catch (error) {
    console.error('Fix enrollments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;