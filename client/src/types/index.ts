export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  avatar?: string;
  isActive: boolean;
  studentId?: string;
  year?: string;
  branch?: string;
  section?: string;
  rollNumber?: string;
  phoneNumber?: string;
  parentContact?: string;
  employeeId?: string;
  department?: string;
  subjects?: string;
  designation?: string;
  experience?: number;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  description?: string;
  thumbnail?: string;
  isPublished: boolean;
  courseTeachers?: CourseTeacher[];
  lessons?: Lesson[];
  assignments?: Assignment[];
  enrollments?: Enrollment[];
  _count?: {
    enrollments: number;
    lessons: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CourseTeacher {
  id: string;
  teacher: {
    firstName: string;
    lastName: string;
    employeeId?: string;
  };
  _count?: {
    enrollments: number;
  };
}

export interface Lesson {
  id: string;
  title: string;
  content?: string;
  videoUrl?: string;
  duration?: number;
  order: number;
  isPublished: boolean;
  courseId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Assignment {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  maxPoints: number;
  courseId: string;
  teacherId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Enrollment {
  id: string;
  progress: number;
  enrolledAt: string;
  userId: string;
  courseId: string;
  courseTeacherId?: string;
  course?: Course;
  courseTeacher?: CourseTeacher;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  userId: string;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (username: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: 'STUDENT' | 'TEACHER';
}