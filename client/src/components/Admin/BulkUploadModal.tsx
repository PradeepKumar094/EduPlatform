import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, Upload, Download, FileText, AlertCircle, CheckCircle } from 'lucide-react';

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadComplete: () => void;
}

interface UploadResult {
  success: number;
  failed: number;
  errors: string[];
}

const BulkUploadModal: React.FC<BulkUploadModalProps> = ({ isOpen, onClose, onUploadComplete }) => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === 'text/csv' || droppedFile.name.endsWith('.csv') || 
          droppedFile.type === 'application/vnd.ms-excel' || droppedFile.name.endsWith('.xlsx')) {
        setFile(droppedFile);
      } else {
        toast.error('Please upload a CSV or Excel file');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'text/csv' || selectedFile.name.endsWith('.csv') || 
          selectedFile.type === 'application/vnd.ms-excel' || selectedFile.name.endsWith('.xlsx')) {
        setFile(selectedFile);
      } else {
        toast.error('Please upload a CSV or Excel file');
      }
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file to upload');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post('/api/admin/users/bulk-upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setResult(response.data);
      
      if (response.data.success > 0) {
        toast.success(`Successfully created ${response.data.success} users!`);
        onUploadComplete();
      }
      
      if (response.data.failed > 0) {
        toast.error(`Failed to create ${response.data.failed} users. Check the results below.`);
      }
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to upload file';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = (type: 'student' | 'teacher') => {
    const studentTemplate = `username,email,firstName,lastName,role,password,year,branch,section,phoneNumber,parentContact
21A91A0501,21A91A0501@rvr.edu,John,Doe,STUDENT,john@123,3rd Year,Computer Science Engineering,A,9876543210,9876543211
21A91A0502,21A91A0502@rvr.edu,Jane,Smith,STUDENT,jane@123,2nd Year,Computer Science Engineering,A,9876543212,9876543213`;

    const teacherTemplate = `username,email,firstName,lastName,role,password,department,subjects,designation,experience
EMP001,emp001@rvr.edu,Dr. Alice,Johnson,TEACHER,alice@123,Computer Science Engineering,"Data Structures,Algorithms,Database Systems",Professor,15
EMP002,emp002@rvr.edu,Prof. Bob,Wilson,TEACHER,bob@123,Mathematics,"Calculus,Linear Algebra,Statistics",Associate Professor,10`;

    const content = type === 'student' ? studentTemplate : teacherTemplate;
    const blob = new Blob([content], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}_template.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const resetModal = () => {
    setFile(null);
    setResult(null);
    setLoading(false);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Bulk Upload Users</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Download Templates */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Download Templates</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => downloadTemplate('student')}
                className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <div className="text-center">
                  <Download className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-900">Student Template</p>
                  <p className="text-xs text-gray-500">CSV format with student fields</p>
                </div>
              </button>

              <button
                onClick={() => downloadTemplate('teacher')}
                className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
              >
                <div className="text-center">
                  <Download className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-900">Teacher Template</p>
                  <p className="text-xs text-gray-500">CSV format with teacher fields</p>
                </div>
              </button>
            </div>
          </div>

          {/* File Upload */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Upload File</h3>
            <div
              className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
                dragActive 
                  ? 'border-primary-500 bg-primary-50' 
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <div className="text-center">
                <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <div className="flex text-sm leading-6 text-gray-600">
                  <label
                    htmlFor="file-upload"
                    className="relative cursor-pointer rounded-md bg-white font-semibold text-primary-600 focus-within:outline-none focus-within:ring-2 focus-within:ring-primary-600 focus-within:ring-offset-2 hover:text-primary-500"
                  >
                    <span>Upload a file</span>
                    <input
                      id="file-upload"
                      name="file-upload"
                      type="file"
                      className="sr-only"
                      accept=".csv,.xlsx,.xls"
                      onChange={handleFileChange}
                    />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs leading-5 text-gray-600">CSV or Excel files only</p>
              </div>
            </div>

            {file && (
              <div className="mt-4 flex items-center p-3 bg-gray-50 rounded-lg">
                <FileText className="h-5 w-5 text-gray-400 mr-3" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{file.name}</p>
                  <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
                </div>
                <button
                  onClick={() => setFile(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Upload Results */}
          {result && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900">Upload Results</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-green-900">Successful</p>
                    <p className="text-lg font-bold text-green-900">{result.success}</p>
                  </div>
                </div>

                <div className="flex items-center p-3 bg-red-50 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-red-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-red-900">Failed</p>
                    <p className="text-lg font-bold text-red-900">{result.failed}</p>
                  </div>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-900 mb-2">Errors:</h4>
                  <div className="max-h-40 overflow-y-auto bg-red-50 rounded-lg p-3">
                    {result.errors.map((error, index) => (
                      <p key={index} className="text-xs text-red-700 mb-1">{error}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Instructions */}
          <div className="bg-blue-50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-blue-900 mb-2">Instructions:</h4>
            <ul className="text-xs text-blue-800 space-y-1">
              <li>• Download the appropriate template (Student or Teacher)</li>
              <li>• For students: username should be their roll number (e.g., 21A91A0501)</li>
              <li>• For teachers: username should be their employee ID (e.g., EMP001)</li>
              <li>• Student year should be B.Tech year (1st Year, 2nd Year, 3rd Year, 4th Year)</li>
              <li>• Username and email must be unique</li>
              <li>• Password field is optional (auto-generated if empty)</li>
              <li>• For teachers, separate multiple subjects with commas</li>
              <li>• Upload the completed CSV file</li>
            </ul>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6 border-t">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            >
              Close
            </button>
            <button
              onClick={handleUpload}
              disabled={!file || loading}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Uploading...' : 'Upload Users'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BulkUploadModal;