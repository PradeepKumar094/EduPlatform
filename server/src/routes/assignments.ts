import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Create assignment (teachers only)
router.post('/', authenticateToken, requireRole(['TEACHER', 'ADMIN']), async (req: AuthRequest, res) => {
  try {
    const { title, description, courseId, dueDate, maxPoints } = req.body;

    // Find the CourseTeacher record for this teacher and course
    const courseTeacher = await prisma.courseTeacher.findUnique({
      where: {
        courseId_teacherId: {
          courseId: courseId,
          teacherId: req.user!.id
        }
      }
    });

    if (!courseTeacher) {
      return res.status(403).json({ error: 'You are not assigned to teach this course' });
    }

    const assignment = await prisma.assignment.create({
      data: {
        title,
        description,
        courseId,
        courseTeacherId: courseTeacher.id,
        dueDate: dueDate ? new Date(dueDate) : null,
        maxPoints: maxPoints || 100
      }
    });

    res.status(201).json(assignment);
  } catch (error) {
    console.error('Create assignment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Submit assignment
router.post('/:id/submit', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { content, fileUrl } = req.body;

    const submission = await prisma.submission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: id,
          studentId: req.user!.id
        }
      },
      update: {
        content,
        fileUrl,
        submittedAt: new Date()
      },
      create: {
        assignmentId: id,
        studentId: req.user!.id,
        content,
        fileUrl
      }
    });

    res.json(submission);
  } catch (error) {
    console.error('Submit assignment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Grade assignment (teachers only)
router.post('/:id/grade', authenticateToken, requireRole(['TEACHER', 'ADMIN']), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { studentId, points, feedback } = req.body;

    const grade = await prisma.grade.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: id,
          studentId
        }
      },
      update: {
        points,
        feedback,
        gradedAt: new Date()
      },
      create: {
        assignmentId: id,
        studentId,
        graderId: req.user!.id,
        points,
        feedback
      }
    });

    res.json(grade);
  } catch (error) {
    console.error('Grade assignment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;