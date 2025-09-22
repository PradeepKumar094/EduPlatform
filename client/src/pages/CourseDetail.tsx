import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Course } from '../types/index.ts';
import { BookOpen, Users, Clock, Play, CheckCircle, User, FileText } from 'lucide-react';
import CourseMaterials from '../components/Student/CourseMaterials.tsx';

const CourseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    if (id) {
      fetchCourse();
    }
  }, [id]);

  const fetchCourse = async () => {
    try {
      const response = await axios.get(`/api/courses/${id}`);
      setCourse(response.data);
    } catch (error) {
      console.error('Failed to fetch course:', error);
      toast.error('Failed to load course');
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setEnrolling(true);
    try {
      await axios.post(`/api/courses/${id}/enroll`);
      toast.success('Successfully enrolled in course!');
      fetchCourse(); // Refresh course data
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to enroll';
      toast.error(message);
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900">Course not found</h2>
        <p className="text-gray-600 mt-2">The course you're looking for doesn't exist.</p>
      </div>
    );
  }

  const isEnrolled = course.enrollments && course.enrollments.length > 0;
  const totalLessons = course.lessons?.length || 0;

  console.log('Course data:', course);
  console.log('Is enrolled:', isEnrolled);
  console.log('Enrollments:', course.enrollments);
  console.log('Course ID:', course.id);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Course Header */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="aspect-w-16 aspect-h-9">
          <img
            src={course.thumbnail || '/api/placeholder/800/400'}
            alt={course.title}
            className="w-full h-64 object-cover"
          />
        </div>

        <div className="p-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1">
                <User className="h-4 w-4 text-gray-500" />
                <div className="text-sm text-gray-600">
                  {course.courseTeachers && course.courseTeachers.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {course.courseTeachers.map((courseTeacher, index) => (
                        <span key={index}>
                          {courseTeacher.teacher.firstName} {courseTeacher.teacher.lastName}
                          {index < course.courseTeachers!.length - 1 && ', '}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span>No teachers assigned</span>
                  )}
                </div>
              </div>
            </div>

            {isEnrolled && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                <CheckCircle className="h-4 w-4 mr-1" />
                Enrolled
              </span>
            )}
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-4">{course.title}</h1>

          <p className="text-gray-600 text-lg mb-6">{course.description}</p>

          <div className="flex items-center space-x-6 text-sm text-gray-500 mb-6">
            <div className="flex items-center">
              <BookOpen className="h-4 w-4 mr-1" />
              <span>{totalLessons} lessons</span>
            </div>
            <div className="flex items-center">
              <Users className="h-4 w-4 mr-1" />
              <span>{course._count?.enrollments || 0} students</span>
            </div>
          </div>

          {!isEnrolled && (
            <button
              onClick={handleEnroll}
              disabled={enrolling}
              className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {enrolling ? 'Enrolling...' : 'Enroll Now'}
            </button>
          )}
        </div>
      </div>

      {/* Course Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Lessons */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Course Content</h2>

            {course.lessons && course.lessons.length > 0 ? (
              <div className="space-y-3">
                {course.lessons.map((lesson, index) => (
                  <div
                    key={lesson.id}
                    className="flex items-center p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex-shrink-0 mr-4">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                        <Play className="h-4 w-4 text-primary-600" />
                      </div>
                    </div>

                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{lesson.title}</h3>
                      {lesson.duration && (
                        <div className="flex items-center text-sm text-gray-500 mt-1">
                          <Clock className="h-3 w-3 mr-1" />
                          <span>{lesson.duration} minutes</span>
                        </div>
                      )}
                    </div>

                    <div className="text-sm text-gray-500">
                      Lesson {index + 1}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No lessons available yet.</p>
            )}
          </div>

          {/* Course Materials */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="mb-4 p-2 bg-yellow-100 rounded text-sm">
              Debug: isEnrolled = {isEnrolled.toString()}, enrollments = {course.enrollments?.length || 0}
            </div>
            <CourseMaterials courseId={course.id} courseName={course.title} />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Assignments */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Assignments</h3>

            {course.assignments && course.assignments.length > 0 ? (
              <div className="space-y-3">
                {course.assignments.map((assignment) => (
                  <div key={assignment.id} className="p-3 border rounded-lg">
                    <h4 className="font-medium text-gray-900">{assignment.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{assignment.description}</p>
                    {assignment.dueDate && (
                      <p className="text-xs text-gray-500 mt-2">
                        Due: {new Date(assignment.dueDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No assignments yet.</p>
            )}
          </div>

          {/* Course Stats */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Stats</h3>

            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Lessons</span>
                <span className="font-medium">{totalLessons}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Students Enrolled</span>
                <span className="font-medium">{course._count?.enrollments || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Assignments</span>
                <span className="font-medium">{course.assignments?.length || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseDetail;