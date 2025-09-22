import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import StudentAssignmentModal from './StudentAssignmentModal.tsx';
import { 
  BookOpen, 
  Plus, 
  Search, 
  Filter, 
  Users, 
  User, 
  Edit, 
  Trash2,
  UserPlus,
  Settings
} from 'lucide-react';

interface Course {
  id: string;
  title: string;
  description?: string;
  courseCode?: string;
  subject?: string;
  semester?: string;
  year?: string;
  branch?: string;
  isPublished: boolean;
  courseTeachers?: CourseTeacher[];
  _count?: {
    enrollments: number;
    lessons: number;
  };
  createdAt: string;
}

interface CourseTeacher {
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

interface Teacher {
  id: string;
  firstName: string;
  lastName: string;
  employeeId?: string;
  department?: string;
}

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  year?: string;
  branch?: string;
  section?: string;
}

const CourseManagement: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [filteredTeachers, setFilteredTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateCourse, setShowCreateCourse] = useState(false);
  const [showAssignTeacher, setShowAssignTeacher] = useState(false);
  const [showAssignStudents, setShowAssignStudents] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [filters, setFilters] = useState({
    search: '',
    branch: 'ALL',
    assigned: 'ALL'
  });

  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    courseCode: '',
    subject: '',
    semester: '',
    year: '',
    branch: ''
  });

  const departments = [
    'Computer Science Engineering',
    'Electronics and Communication Engineering',
    'Electrical and Electronics Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Information Technology',
    'Chemical Engineering',
    'Biotechnology'
  ];

  const semesters = ['1st Semester', '2nd Semester', '3rd Semester', '4th Semester', '5th Semester', '6th Semester', '7th Semester', '8th Semester'];
  const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

  useEffect(() => {
    fetchCourses();
    fetchTeachers();
    fetchStudents();
  }, []);

  const fetchCourses = async () => {
    try {
      const response = await axios.get('/api/admin/courses');
      setCourses(response.data);
    } catch (error) {
      console.error('Failed to fetch courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const response = await axios.get('/api/admin/users?role=TEACHER&limit=1000');
      setTeachers(response.data.users);
      setFilteredTeachers(response.data.users);
    } catch (error) {
      console.error('Failed to fetch teachers:', error);
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await axios.get('/api/admin/users?role=STUDENT&limit=1000');
      setStudents(response.data.users);
    } catch (error) {
      console.error('Failed to fetch students:', error);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('/api/admin/courses', courseForm);
      toast.success('Course created successfully!');
      setShowCreateCourse(false);
      setCourseForm({
        title: '',
        description: '',
        courseCode: '',
        subject: '',
        semester: '',
        year: '',
        branch: ''
      });
      fetchCourses();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to create course';
      toast.error(message);
    }
  };

  const handleAssignTeacher = async (teacherId: string) => {
    if (!selectedCourse) return;
    
    try {
      await axios.post(`/api/admin/courses/${selectedCourse.id}/assign-teacher`, {
        teacherId
      });
      toast.success('Teacher assigned successfully!');
      setShowAssignTeacher(false);
      setSelectedCourse(null);
      fetchCourses();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to assign teacher';
      toast.error(message);
    }
  };

  const handleRemoveTeacher = async (courseId: string, teacherId: string) => {
    try {
      await axios.delete(`/api/admin/courses/${courseId}/teachers/${teacherId}`);
      toast.success('Teacher removed successfully!');
      fetchCourses();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to remove teacher';
      toast.error(message);
    }
  };

  const handleDeleteCourse = async (courseId: string, courseTitle: string) => {
    if (!window.confirm(`Are you sure you want to delete the course "${courseTitle}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await axios.delete(`/api/admin/courses/${courseId}`);
      toast.success('Course deleted successfully!');
      fetchCourses();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to delete course';
      toast.error(message);
    }
  };

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(filters.search.toLowerCase()) ||
                         course.courseCode?.toLowerCase().includes(filters.search.toLowerCase()) ||
                         course.subject?.toLowerCase().includes(filters.search.toLowerCase());
    
    const matchesBranch = filters.branch === 'ALL' || course.branch === filters.branch;
    
    const matchesAssigned = filters.assigned === 'ALL' || 
                           (filters.assigned === 'ASSIGNED' && course.courseTeachers && course.courseTeachers.length > 0) ||
                           (filters.assigned === 'UNASSIGNED' && (!course.courseTeachers || course.courseTeachers.length === 0));
    
    return matchesSearch && matchesBranch && matchesAssigned;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Course Management</h2>
          <p className="text-gray-600 mt-1">Create and manage courses for your organization</p>
        </div>
        
        <button
          onClick={() => setShowCreateCourse(true)}
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Create Course</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg border">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search courses..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="pl-10 pr-3 py-2 border border-gray-300 rounded-md w-full focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={filters.branch}
              onChange={(e) => setFilters({ ...filters, branch: e.target.value })}
              className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="ALL">All Branches</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
            
            <select
              value={filters.assigned}
              onChange={(e) => setFilters({ ...filters, assigned: e.target.value })}
              className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="ALL">All Courses</option>
              <option value="ASSIGNED">Assigned to Teacher</option>
              <option value="UNASSIGNED">Unassigned</option>
            </select>
          </div>
        </div>
      </div>

      {/* Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.map((course) => (
          <div key={course.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {course.title}
                  </h3>
                  {course.courseCode && (
                    <p className="text-sm text-gray-500 mb-2">Code: {course.courseCode}</p>
                  )}
                </div>
                <div className="flex space-x-1">
                  <button 
                    className="p-1 text-gray-400 hover:text-gray-600"
                    title="Edit course"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => handleDeleteCourse(course.id, course.title)}
                    className="p-1 text-gray-400 hover:text-red-600"
                    title="Delete course"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                {course.description}
              </p>

              <div className="space-y-2 mb-4">
                {course.subject && (
                  <div className="text-xs text-gray-500">
                    <span className="font-medium">Subject:</span> {course.subject}
                  </div>
                )}
                {course.branch && (
                  <div className="text-xs text-gray-500">
                    <span className="font-medium">Branch:</span> {course.branch}
                  </div>
                )}
                {course.year && course.semester && (
                  <div className="text-xs text-gray-500">
                    <span className="font-medium">Year/Sem:</span> {course.year} - {course.semester}
                  </div>
                )}
              </div>

              {/* Teachers Assignment */}
              <div className="mb-4">
                {course.courseTeachers && course.courseTeachers.length > 0 ? (
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-gray-600 mb-2">
                      Assigned Teachers ({course.courseTeachers.length})
                    </div>
                    {course.courseTeachers.map((courseTeacher) => (
                      <div key={courseTeacher.id} className="flex items-center justify-between text-sm text-green-700 bg-green-50 rounded-lg p-2">
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-2" />
                          <span>
                            {courseTeacher.teacher.firstName} {courseTeacher.teacher.lastName}
                            {courseTeacher.teacher.employeeId && ` (${courseTeacher.teacher.employeeId})`}
                          </span>
                          <span className="ml-2 text-xs text-gray-500">
                            • {courseTeacher._count?.enrollments || 0} students
                          </span>
                        </div>
                        <button
                          onClick={() => handleRemoveTeacher(course.id, courseTeacher.teacher.id)}
                          className="text-red-500 hover:text-red-700 p-1"
                          title="Remove teacher"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center text-sm text-orange-700 bg-orange-50 rounded-lg p-2">
                    <User className="h-4 w-4 mr-2" />
                    <span>No teachers assigned</span>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                <div className="flex items-center">
                  <Users className="h-4 w-4 mr-1" />
                  <span>{course._count?.enrollments || 0} students</span>
                </div>
                <div className="flex items-center">
                  <BookOpen className="h-4 w-4 mr-1" />
                  <span>{course._count?.lessons || 0} lessons</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    setSelectedCourse(course);
                    setShowAssignTeacher(true);
                  }}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs py-2 px-3 rounded-md transition-colors"
                >
                  Add Teacher
                </button>
                <button
                  onClick={() => {
                    setSelectedCourse(course);
                    setShowAssignStudents(true);
                  }}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs py-2 px-3 rounded-md transition-colors"
                >
                  Manage Students
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredCourses.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No courses found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {filters.search || filters.branch !== 'ALL' || filters.assigned !== 'ALL'
              ? 'Try adjusting your search filters.'
              : 'Get started by creating your first course.'
            }
          </p>
        </div>
      )}

      {/* Create Course Modal */}
      {showCreateCourse && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">Create New Course</h2>
              <button
                onClick={() => setShowCreateCourse(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateCourse} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Course Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="Enter course title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Course Code
                  </label>
                  <input
                    type="text"
                    value={courseForm.courseCode}
                    onChange={(e) => setCourseForm({ ...courseForm, courseCode: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="e.g., CS101"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={courseForm.subject}
                    onChange={(e) => setCourseForm({ ...courseForm, subject: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="Enter subject name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Branch
                  </label>
                  <select
                    value={courseForm.branch}
                    onChange={(e) => setCourseForm({ ...courseForm, branch: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="">Select Branch</option>
                    {departments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Year
                  </label>
                  <select
                    value={courseForm.year}
                    onChange={(e) => setCourseForm({ ...courseForm, year: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="">Select Year</option>
                    {years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={courseForm.semester}
                    onChange={(e) => setCourseForm({ ...courseForm, semester: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="">Select Semester</option>
                    {semesters.map(sem => (
                      <option key={sem} value={sem}>{sem}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Enter course description"
                />
              </div>

              <div className="flex justify-end space-x-4 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowCreateCourse(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors"
                >
                  Create Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Teacher Modal */}
      {showAssignTeacher && selectedCourse && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">Assign Teacher</h2>
              <button
                onClick={() => {
                  setShowAssignTeacher(false);
                  setSelectedCourse(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm text-gray-600 mb-4">
                Select a teacher for: <strong>{selectedCourse.title}</strong>
              </p>
              
              {/* Search and Filter */}
              <div className="mb-4 space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search teachers by name or employee ID..."
                    className="pl-10 pr-3 py-2 border border-gray-300 rounded-md w-full text-sm focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                    onChange={(e) => {
                      const searchTerm = e.target.value.toLowerCase();
                      const filtered = teachers.filter(teacher =>
                        teacher.firstName.toLowerCase().includes(searchTerm) ||
                        teacher.lastName.toLowerCase().includes(searchTerm) ||
                        (teacher.employeeId && teacher.employeeId.toLowerCase().includes(searchTerm))
                      );
                      setFilteredTeachers(filtered);
                    }}
                  />
                </div>
                
                <select
                  className="w-full text-sm border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  onChange={(e) => {
                    const dept = e.target.value;
                    if (dept === '') {
                      setFilteredTeachers(teachers);
                    } else {
                      const filtered = teachers.filter(teacher => teacher.department === dept);
                      setFilteredTeachers(filtered);
                    }
                  }}
                >
                  <option value="">All Departments</option>
                  {departments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {(filteredTeachers.length > 0 ? filteredTeachers : teachers).map((teacher) => (
                  <button
                    key={teacher.id}
                    onClick={() => handleAssignTeacher(teacher.id)}
                    className="w-full text-left p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="font-medium text-gray-900">
                      {teacher.firstName} {teacher.lastName}
                    </div>
                    <div className="text-sm text-gray-500">
                      {teacher.employeeId && `ID: ${teacher.employeeId}`}
                      {teacher.department && ` • ${teacher.department}`}
                    </div>
                  </button>
                ))}
              </div>
              
              {(filteredTeachers.length === 0 && teachers.length > 0) && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No teachers found matching your criteria</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Student Assignment Modal */}
      <StudentAssignmentModal
        isOpen={showAssignStudents}
        onClose={() => {
          setShowAssignStudents(false);
          setSelectedCourse(null);
        }}
        course={selectedCourse}
        onAssignmentComplete={fetchCourses}
      />
    </div>
  );
};

export default CourseManagement;