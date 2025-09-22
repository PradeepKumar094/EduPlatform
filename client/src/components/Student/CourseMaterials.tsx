import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Download, 
  FileText, 
  File,
  FileSpreadsheet,
  FileImage,
  User,
  Calendar
} from 'lucide-react';

interface CourseMaterial {
  id: string;
  title: string;
  description?: string;
  fileName: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
  uploadedBy: {
    firstName: string;
    lastName: string;
  };
  courseTeacher: {
    teacher: {
      firstName: string;
      lastName: string;
    };
  };
}

interface CourseMaterialsProps {
  courseId: string;
  courseName: string;
}

const CourseMaterials: React.FC<CourseMaterialsProps> = ({ courseId, courseName }) => {
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Check if user is authenticated
  const token = localStorage.getItem('token');
  console.log('Auth token exists:', !!token);
  console.log('Axios auth header:', axios.defaults.headers.common['Authorization']);

  useEffect(() => {
    fetchMaterials();
  }, [courseId]);

  const fetchMaterials = async () => {
    try {
      console.log('Fetching materials for course:', courseId);
      console.log('Current axios headers:', axios.defaults.headers.common);
      
      const response = await axios.get(`/api/materials/course/${courseId}`);
      console.log('Materials response:', response.data);
      setMaterials(response.data);
    } catch (error: any) {
      console.error('Failed to fetch materials:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      
      if (error.response?.status === 401) {
        toast.error('Please login to access materials');
      } else if (error.response?.status === 403) {
        toast.error('You do not have access to this course');
      } else {
        toast.error('Failed to load materials');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (materialId: string, fileName: string) => {
    try {
      const response = await axios.get(`/api/materials/download/${materialId}`, {
        responseType: 'blob',
      });

      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Download started');
    } catch (error) {
      console.error('Download failed:', error);
      toast.error('Failed to download file');
    }
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <FileImage className="h-5 w-5 text-blue-500" />;
    if (mimeType.includes('pdf')) return <FileText className="h-5 w-5 text-red-500" />;
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return <FileSpreadsheet className="h-5 w-5 text-green-500" />;
    return <File className="h-5 w-5 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900">Course Materials</h3>
        <p className="text-sm text-gray-600">{courseName}</p>
        <div className="text-xs text-gray-500 mt-1">
          Debug: courseId = {courseId}, materials count = {materials.length}
        </div>
        <div className="mt-2 space-x-2">
          <button 
            onClick={fetchMaterials}
            className="px-3 py-1 bg-blue-500 text-white text-xs rounded"
          >
            Refresh Materials
          </button>
          <button 
            onClick={async () => {
              try {
                const response = await axios.get('/api/materials/test-simple');
                console.log('Test response:', response.data);
                toast.success(`Test successful: ${response.data.materialsCount} materials found`);
              } catch (error) {
                console.error('Test failed:', error);
                toast.error('Test failed');
              }
            }}
            className="px-3 py-1 bg-green-500 text-white text-xs rounded"
          >
            Test API
          </button>
        </div>
      </div>

      {/* Materials List */}
      {materials.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No materials available</h3>
          <p className="mt-1 text-sm text-gray-500">Your teacher hasn't uploaded any materials yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {materials.map((material) => (
            <div key={material.id} className="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  <div className="mt-1">
                    {getFileIcon(material.mimeType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-900 truncate">
                      {material.title}
                    </h4>
                    {material.description && (
                      <p className="text-sm text-gray-600 mt-1">{material.description}</p>
                    )}
                    
                    <div className="flex items-center space-x-4 mt-3 text-xs text-gray-500">
                      <div className="flex items-center space-x-1">
                        <User className="h-3 w-3" />
                        <span>
                          {material.courseTeacher.teacher.firstName} {material.courseTeacher.teacher.lastName}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(material.createdAt).toLocaleDateString()}</span>
                      </div>
                      <span>{formatFileSize(material.fileSize)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="ml-4">
                  <button
                    onClick={() => handleDownload(material.id, material.originalName)}
                    className="flex items-center space-x-2 px-3 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm rounded-md transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CourseMaterials;