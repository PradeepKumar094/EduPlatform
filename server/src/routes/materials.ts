import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/materials';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow common document types
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'image/jpeg',
      'image/png',
      'image/gif'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only documents, images, and common office files are allowed.'));
    }
  }
});

// Upload course material (teachers only)
router.post('/upload', authenticateToken, requireRole(['TEACHER']), upload.single('file'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { courseTeacherId, title, description } = req.body;

    // Verify teacher has access to this course
    const courseTeacher = await prisma.courseTeacher.findFirst({
      where: {
        id: courseTeacherId,
        teacherId: req.user!.id
      },
      include: {
        course: {
          select: { title: true }
        }
      }
    });

    if (!courseTeacher) {
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      return res.status(403).json({ error: 'You do not have permission to upload to this course' });
    }

    // Create material record
    const material = await prisma.courseMaterial.create({
      data: {
        title: title || req.file.originalname,
        description: description || null,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        courseTeacherId: courseTeacherId,
        uploadedById: req.user!.id
      },
      include: {
        uploadedBy: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      }
    });

    res.status(201).json(material);
  } catch (error) {
    console.error('Upload material error:', error);
    
    // Clean up file if there was an error
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.error('Error cleaning up file:', cleanupError);
      }
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get materials for a course (students and teachers) - TEMPORARILY BYPASS AUTH FOR DEBUGGING
router.get('/course/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    
    console.log(`Materials request for course ${courseId} - BYPASSING AUTH FOR DEBUGGING`);

    // Get materials for this course
    const materials = await prisma.courseMaterial.findMany({
      where: {
        courseTeacher: {
          courseId: courseId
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

    console.log(`Found ${materials.length} materials for course ${courseId}`);
    res.json(materials);
  } catch (error) {
    console.error('Get materials error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Download material
router.get('/download/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const material = await prisma.courseMaterial.findUnique({
      where: { id },
      include: {
        courseTeacher: {
          include: {
            course: true
          }
        }
      }
    });

    if (!material) {
      return res.status(404).json({ error: 'Material not found' });
    }

    // Check if user has access to this course
    const courseId = material.courseTeacher.courseId;
    const hasAccess = await prisma.$transaction(async (tx) => {
      if (req.user!.role === 'STUDENT') {
        const enrollment = await tx.enrollment.findFirst({
          where: {
            userId: req.user!.id,
            courseId: courseId
          }
        });
        return !!enrollment;
      }

      if (req.user!.role === 'TEACHER') {
        const courseTeacher = await tx.courseTeacher.findFirst({
          where: {
            teacherId: req.user!.id,
            courseId: courseId
          }
        });
        return !!courseTeacher;
      }

      return req.user!.role === 'ADMIN';
    });

    if (!hasAccess) {
      return res.status(403).json({ error: 'You do not have access to this material' });
    }

    // Check if file exists
    if (!fs.existsSync(material.filePath)) {
      return res.status(404).json({ error: 'File not found on server' });
    }

    // Set appropriate headers for download
    res.setHeader('Content-Disposition', `attachment; filename="${material.originalName}"`);
    res.setHeader('Content-Type', material.mimeType);
    res.setHeader('Content-Length', material.fileSize.toString());

    // Stream the file
    const fileStream = fs.createReadStream(material.filePath);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download material error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete material (teachers only - own materials)
router.delete('/:id', authenticateToken, requireRole(['TEACHER']), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const material = await prisma.courseMaterial.findUnique({
      where: { id },
      include: {
        courseTeacher: true
      }
    });

    if (!material) {
      return res.status(404).json({ error: 'Material not found' });
    }

    // Check if teacher owns this material
    if (material.courseTeacher.teacherId !== req.user!.id) {
      return res.status(403).json({ error: 'You can only delete your own materials' });
    }

    // Delete file from filesystem
    try {
      if (fs.existsSync(material.filePath)) {
        fs.unlinkSync(material.filePath);
      }
    } catch (fileError) {
      console.error('Error deleting file:', fileError);
    }

    // Delete from database
    await prisma.courseMaterial.delete({
      where: { id }
    });

    res.json({ message: 'Material deleted successfully' });
  } catch (error) {
    console.error('Delete material error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get materials for teacher's course
router.get('/teacher/course/:courseTeacherId', authenticateToken, requireRole(['TEACHER']), async (req: AuthRequest, res) => {
  try {
    const { courseTeacherId } = req.params;

    // Verify teacher owns this course assignment
    const courseTeacher = await prisma.courseTeacher.findFirst({
      where: {
        id: courseTeacherId,
        teacherId: req.user!.id
      }
    });

    if (!courseTeacher) {
      return res.status(403).json({ error: 'You do not have access to this course' });
    }

    const materials = await prisma.courseMaterial.findMany({
      where: {
        courseTeacherId: courseTeacherId
      },
      include: {
        uploadedBy: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(materials);
  } catch (error) {
    console.error('Get teacher materials error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Simple test endpoint without auth
router.get('/test-simple', async (req, res) => {
  try {
    const materials = await prisma.courseMaterial.findMany({
      include: {
        uploadedBy: {
          select: { firstName: true, lastName: true }
        },
        courseTeacher: {
          include: {
            course: { select: { title: true } },
            teacher: { select: { firstName: true, lastName: true } }
          }
        }
      }
    });
    
    res.json({
      message: 'Test endpoint working',
      materialsCount: materials.length,
      materials: materials
    });
  } catch (error) {
    console.error('Test endpoint error:', error);
    res.status(500).json({ error: 'Test failed' });
  }
});

// Test endpoint to debug materials access
router.get('/test/:courseId/:userId', async (req, res) => {
  try {
    const { courseId, userId } = req.params;
    
    console.log(`Testing materials access for user ${userId} in course ${courseId}`);
    
    // Check enrollment
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId: userId,
        courseId: courseId
      },
      include: {
        user: { select: { firstName: true, lastName: true, role: true } },
        course: { select: { title: true } },
        courseTeacher: {
          include: {
            teacher: { select: { firstName: true, lastName: true } }
          }
        }
      }
    });
    
    console.log('Enrollment found:', enrollment);
    
    // Get materials
    const materials = await prisma.courseMaterial.findMany({
      where: {
        courseTeacher: {
          courseId: courseId
        }
      },
      include: {
        uploadedBy: {
          select: { firstName: true, lastName: true }
        },
        courseTeacher: {
          include: {
            teacher: { select: { firstName: true, lastName: true } },
            course: { select: { title: true } }
          }
        }
      }
    });
    
    console.log('Materials found:', materials);
    
    res.json({
      enrollment,
      materials,
      hasAccess: !!enrollment
    });
  } catch (error) {
    console.error('Test materials error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;