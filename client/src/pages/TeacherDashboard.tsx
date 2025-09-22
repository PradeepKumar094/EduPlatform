import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext.tsx';
import { BookOpen, Users, TrendingUp, Calendar, User, GraduationCap, FileText } from 'lucide-react';
import MaterialManager from '../components/Teacher/MaterialManager.tsx';

interface CourseTeacher {
  id: string;
  course: {
    id: string;
    title: string;
    description?: string;
    courseCode?: string;
    subject?: string;
    semester?: string;
    year?: string;
    branch?: string;
    _count: {
      lessons: number;
    };
  };
  enrollments: {
    id: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      username: string;
      year?: string;
      branch?: string;
      section?: string;
    };
  }[];
  createdAt: string;
}

const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const [courseTeachers, setCourseTeachers] = useState<CourseTeacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCourseTeacher, setSelectedCourseTeacher] = useState<CourseTeacher | null>(null);

  useEffect(() => {
    fetchTeacherCourses();
  }, []);

  const fetchTeacherCourses = async () => {
    try {
      const response = await axios.get('/api/courses/my/teaching');
      console.log('Teacher courses response:', response.data);
      setCourseTeachers(response.data || []);
      setError(null);
    } catch (error) {
      console.error('Failed to fetch teacher courses:', error);
      setError('Failed to load your courses. Please try again.');
      setCourseTeachers([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">{error}</div>
        <button 
          onClick={fetchTeacherCourses}
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg"
        >
          Try Again
        </button>
      </div>
    );
  }

  const totalStudents = courseTeachers?.reduce((acc, ct) => acc + (ct.enrollments?.length || 0), 0) || 0;
  const totalCourses = courseTeachers?.length || 0;
  const totalLessons = courseTeachers?.reduce((acc, ct) => acc + (ct.course._count?.lessons || 0), 0) || 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">My Teaching Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome back, {user?.firstName}!</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-primary-100 rounded-lg">
              <BookOpen className="h-6 w-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Assigned Courses</p>
              <p className="text-2xl font-semibold text-gray-900">{totalCourses}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Users className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Students</p>
              <p className="text-2xl font-semibold text-gray-900">{totalStudents}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <GraduationCap className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Lessons</p>
              <p className="text-2xl font-semibold text-gray-900">{totalLessons}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Calendar className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">This Month</p>
              <p className="text-2xl font-semibold text-gray-900">
                {courseTeachers?.filter(ct => 
                  new Date(ct.createdAt).getMonth() === new Date().getMonth()
                ).length || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Assigned Courses */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">My Assigned Courses</h2>
        
        {!courseTeachers || courseTeachers.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border">
            <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No courses assigned yet</h3>
            <p className="mt-1 text-sm text-gray-500">Contact your admin to get courses assigned to you.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courseTeachers?.map((courseTeacher) => (
              <div key={courseTeacher.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">
                        {courseTeacher.course.title}
                      </h3>
                      {courseTeacher.course.courseCode && (
                        <p className="text-sm text-gray-500 mb-2">Code: {courseTeacher.course.courseCode}</p>
                      )}
                    </div>
                  </div>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {courseTeacher.course.description}
                  </p>

                  <div className="space-y-2 mb-4">
                    {courseTeacher.course.subject && (
                      <div className="text-xs text-gray-500">
                        <span className="font-medium">Subject:</span> {courseTeacher.course.subject}
                      </div>
                    )}
                    {courseTeacher.course.branch && (
                      <div className="text-xs text-gray-500">
                        <span className="font-medium">Branch:</span> {courseTeacher.course.branch}
                      </div>
                    )}
                    {courseTeacher.course.year && courseTeacher.course.semester && (
                      <div className="text-xs text-gray-500">
                        <span className="font-medium">Year/Sem:</span> {courseTeacher.course.year} - {courseTeacher.course.semester}
                      </div>
                    )}
                  </div>

                  {/* Students List */}
                  <div className="mb-4">
                    <div className="text-xs font-medium text-gray-600 mb-2">
                      My Students ({courseTeacher.enrollments?.length || 0})
                    </div>
                    {courseTeacher.enrollments && courseTeacher.enrollments.length > 0 ? (
                      <div className="max-h-32 overflow-y-auto space-y-1">
                        {courseTeacher.enrollments?.map((enrollment) => (
                          <div key={enrollment.id} className="flex items-center text-xs text-gray-600 bg-gray-50 rounded p-2">
                            <User className="h-3 w-3 mr-2" />
                            <span className="flex-1">
                              {enrollment.user.firstName} {enrollment.user.lastName}
                            </span>
                            <span className="text-gray-400">
                              {enrollment.user.username}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-gray-500 bg-gray-50 rounded p-2 text-center">
                        No students assigned yet
                      </div>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-1" />
                      <span>{courseTeacher.enrollments?.length || 0} students</span>
                    </div>
                    <div className="flex items-center">
                      <BookOpen className="h-4 w-4 mr-1" />
                      <span>{courseTeacher.course._count?.lessons || 0} lessons</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => setSelectedCourseTeacher(courseTeacher)}
                      className="flex-1 bg-primary-600 hover:bg-primary-700 text-white text-xs py-2 px-3 rounded-md transition-colors"
                    >
                      Manage Materials
                    </button>
                    <button className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs py-2 px-3 rounded-md transition-colors">
                      View Students
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Material Management Modal */}
      {selectedCourseTeacher && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                Manage Materials - {selectedCourseTeacher.course.title}
              </h2>
              <button
                onClick={() => setSelectedCourseTeacher(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <MaterialManager
                courseTeacherId={selectedCourseTeacher.id}
                courseName={selectedCourseTeacher.course.title}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;