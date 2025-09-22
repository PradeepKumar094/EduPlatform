import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, Search, Users, UserCheck, UserX } from 'lucide-react';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  year?: string;
  branch?: string;
  section?: string;
}

interface Enrollment {
  id: string;
  user: Student;
  enrolledAt: string;
}

interface CourseTeacher {
  id: string;
  teacher: {
    id: string;
    firstName: string;
    lastName: string;
    employeeId?: string;
  };
  enrollments: {
    id: string;
    user: Student;
  }[];
}

interface StudentAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: {
    id: string;
    title: string;
    branch?: string;
    year?: string;
    courseTeachers?: CourseTeacher[];
  } | null;
  onAssignmentComplete: () => void;
}

const StudentAssignmentModal: React.FC<StudentAssignmentModalProps> = ({
  isOpen,
  onClose,
  course,
  onAssignmentComplete
}) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [courseTeachers, setCourseTeachers] = useState<CourseTeacher[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState({
    year: 'ALL',
    branch: 'ALL',
    section: 'ALL'
  });

  useEffect(() => {
    if (isOpen && course) {
      fetchStudents();
      fetchCourseTeachers();
    }
  }, [isOpen, course]);

  const fetchStudents = async () => {
    try {
      const response = await axios.get('/api/admin/users?role=STUDENT&limit=1000');
      setStudents(response.data.users);
    } catch (error) {
      console.error('Failed to fetch students:', error);
    }
  };

  const fetchCourseTeachers = async () => {
    if (!course) return;
    
    try {
      const response = await axios.get(`/api/admin/courses/${course.id}/teachers`);
      setCourseTeachers(response.data);
    } catch (error) {
      console.error('Failed to fetch course teachers:', error);
    }
  };

  const handleAssignStudents = async () => {
    if (!course || !selectedTeacher || selectedStudents.length === 0) {
      toast.error('Please select a teacher and at least one student');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`/api/admin/courses/${course.id}/teachers/${selectedTeacher}/assign-students`, {
        studentIds: selectedStudents
      });
      
      toast.success(`Successfully assigned ${selectedStudents.length} students to the teacher!`);
      setSelectedStudents([]);
      fetchCourseTeachers();
      onAssignmentComplete();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to assign students';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveStudent = async (studentId: string) => {
    if (!course) return;

    try {
      await axios.delete(`/api/admin/courses/${course.id}/students/${studentId}`);
      toast.success('Student removed from course');
      fetchCourseTeachers();
      onAssignmentComplete();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to remove student';
      toast.error(message);
    }
  };

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudents(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const enrolledStudentIds = courseTeachers.flatMap(ct => ct.enrollments.map(e => e.user.id));
  
  const filteredStudents = students.filter(student => {
    const isEnrolled = enrolledStudentIds.includes(student.id);
    const matchesSearch = 
      student.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.username.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesYear = filter.year === 'ALL' || student.year === filter.year;
    const matchesBranch = filter.branch === 'ALL' || student.branch === filter.branch;
    const matchesSection = filter.section === 'ALL' || student.section === filter.section;
    
    return !isEnrolled && matchesSearch && matchesYear && matchesBranch && matchesSection;
  });

  const handleSelectAll = () => {
    if (selectedStudents.length === filteredStudents.length) {
      // Deselect all
      setSelectedStudents([]);
    } else {
      // Select all filtered students
      setSelectedStudents(filteredStudents.map(student => student.id));
    }
  };

  const isAllSelected = selectedStudents.length === filteredStudents.length && filteredStudents.length > 0;

  const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
  const sections = ['A', 'B', 'C'];
  const branches = [
    'Computer Science Engineering',
    'Electronics and Communication Engineering',
    'Electrical and Electronics Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Information Technology',
    'Chemical Engineering',
    'Biotechnology'
  ];

  if (!isOpen || !course) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            Manage Students - {course.title}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="flex h-[calc(90vh-120px)]">
          {/* Left Panel - Available Students */}
          <div className="flex-1 border-r">
            <div className="p-4 border-b bg-gray-50">
              <h3 className="font-medium text-gray-900 mb-3">Available Students</h3>
              
              {/* Teacher Selection */}
              {course?.courseTeachers && course.courseTeachers.length > 0 && (
                <div className="mb-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assign to Teacher
                  </label>
                  <select
                    value={selectedTeacher}
                    onChange={(e) => setSelectedTeacher(e.target.value)}
                    className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="">Select Teacher</option>
                    {course.courseTeachers.map(ct => (
                      <option key={ct.id} value={ct.id}>
                        {ct.teacher.firstName} {ct.teacher.lastName}
                        {ct.teacher.employeeId && ` (${ct.teacher.employeeId})`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Select All Button */}
              {filteredStudents.length > 0 && (
                <div className="mb-3">
                  <button
                    onClick={handleSelectAll}
                    className={`w-full text-sm py-2 px-3 rounded border transition-colors ${
                      isAllSelected
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {isAllSelected ? 'Deselect All' : 'Select All'} ({filteredStudents.length} students)
                  </button>
                </div>
              )}
              
              {/* Search and Filters */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-3 py-2 border border-gray-300 rounded-md w-full text-sm focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={filter.year}
                    onChange={(e) => setFilter({ ...filter, year: e.target.value })}
                    className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="ALL">All Years</option>
                    {years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                  
                  <select
                    value={filter.branch}
                    onChange={(e) => setFilter({ ...filter, branch: e.target.value })}
                    className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="ALL">All Branches</option>
                    {branches.map(branch => (
                      <option key={branch} value={branch}>{branch.split(' ')[0]}</option>
                    ))}
                  </select>
                  
                  <select
                    value={filter.section}
                    onChange={(e) => setFilter({ ...filter, section: e.target.value })}
                    className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="ALL">All Sections</option>
                    {sections.map(section => (
                      <option key={section} value={section}>Section {section}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-y-auto h-full p-4">
              <div className="space-y-2">
                {filteredStudents.map((student) => (
                  <div
                    key={student.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedStudents.includes(student.id)
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => toggleStudentSelection(student.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-sm text-gray-900">
                          {student.firstName} {student.lastName}
                        </div>
                        <div className="text-xs text-gray-500">
                          ID: {student.username}
                        </div>
                        <div className="text-xs text-gray-500">
                          {student.year} • {student.branch} • Section {student.section}
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                          selectedStudents.includes(student.id)
                            ? 'bg-primary-600 border-primary-600'
                            : 'border-gray-300'
                        }`}>
                          {selectedStudents.includes(student.id) && (
                            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {filteredStudents.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No available students found</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel - Teachers and Their Students */}
          <div className="flex-1">
            <div className="p-4 border-b bg-gray-50">
              <h3 className="font-medium text-gray-900">
                Teachers & Students ({courseTeachers.reduce((acc, ct) => acc + ct.enrollments.length, 0)} total)
              </h3>
            </div>

            <div className="overflow-y-auto h-full p-4">
              <div className="space-y-4">
                {courseTeachers.map((courseTeacher) => (
                  <div key={courseTeacher.id} className="border rounded-lg">
                    <div className="p-3 bg-blue-50 border-b">
                      <div className="font-medium text-sm text-blue-900">
                        {courseTeacher.teacher.firstName} {courseTeacher.teacher.lastName}
                        {courseTeacher.teacher.employeeId && ` (${courseTeacher.teacher.employeeId})`}
                      </div>
                      <div className="text-xs text-blue-700">
                        {courseTeacher.enrollments.length} students assigned
                      </div>
                    </div>
                    
                    <div className="p-2 space-y-1">
                      {courseTeacher.enrollments.map((enrollment) => (
                        <div
                          key={enrollment.id}
                          className="flex items-center justify-between p-2 bg-green-50 rounded text-sm"
                        >
                          <div>
                            <div className="font-medium text-gray-900">
                              {enrollment.user.firstName} {enrollment.user.lastName}
                            </div>
                            <div className="text-xs text-gray-500">
                              {enrollment.user.username} • {enrollment.user.year} • Section {enrollment.user.section}
                            </div>
                          </div>
                          <button
                            onClick={() => handleRemoveStudent(enrollment.user.id)}
                            className="text-red-500 hover:text-red-700 p-1"
                            title="Remove student"
                          >
                            <UserX className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                      
                      {courseTeacher.enrollments.length === 0 && (
                        <div className="text-center py-4 text-gray-500 text-sm">
                          No students assigned to this teacher
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              
              {courseTeachers.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No teachers assigned to this course yet</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t bg-gray-50">
          <div className="text-sm text-gray-600">
            {selectedStudents.length > 0 && (
              <span>{selectedStudents.length} of {filteredStudents.length} student(s) selected</span>
            )}
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
            {selectedStudents.length > 0 && selectedTeacher && (
              <button
                onClick={handleAssignStudents}
                disabled={loading}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Assigning...' : `Assign ${selectedStudents.length} Student(s) to Teacher`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentAssignmentModal;