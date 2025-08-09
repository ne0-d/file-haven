import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  CloudArrowUpIcon, 
  DocumentIcon,
  XMarkIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { useFiles } from '../contexts/FileContext';
import { formatFileSize } from '../services/api';

const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024; 

const FileUpload = () => {
  const { uploadFile, loading } = useFiles();
  const [uploadProgress, setUploadProgress] = useState({});
  const [dragActive, setDragActive] = useState(false);

  const onDropAccepted = useCallback(async (acceptedFiles) => {
    for (const file of acceptedFiles) {
      try {
        setUploadProgress(prev => ({
          ...prev,
          [file.name]: { status: 'uploading', progress: 0, fileSize: file.size }
        }));

        await uploadFile(file);
        
        setUploadProgress(prev => ({
          ...prev,
          [file.name]: { status: 'success', progress: 100, fileSize: file.size }
        }));

        setTimeout(() => {
          setUploadProgress(prev => {
            const newProgress = { ...prev };
            delete newProgress[file.name];
            return newProgress;
          });
        }, 3000);

      } catch (error) {
        setUploadProgress(prev => ({
          ...prev,
          [file.name]: { status: 'error', progress: 0, error: error.message, fileSize: file.size }
        }));

        setTimeout(() => {
          setUploadProgress(prev => {
            const newProgress = { ...prev };
            delete newProgress[file.name];
            return newProgress;
          });
        }, 5000);
      }
    }
  }, [uploadFile]);

  const onDropRejected = useCallback((rejectedFiles) => {
    for (const fileRejection of rejectedFiles) {
      const { file, errors } = fileRejection;
      const errorMessage = errors[0]?.message || 'File was rejected.';

      setUploadProgress(prev => ({
        ...prev,
        [file.name]: {
          status: 'error',
          progress: 0,
          fileSize: file.size,
          error: errorMessage,
        }
      }));
      
      // Auto-clear the error from the list after 5 seconds
      setTimeout(() => {
        setUploadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[file.name];
          return newProgress;
        });
      }, 5000);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDropAccepted, 
    onDropRejected, 
    disabled: loading,
    multiple: true,
    maxSize: MAX_FILE_SIZE_BYTES,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
  });


  const getUploadStatusIcon = (status) => {
    switch (status) {
      case 'uploading':
        return <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>;
      case 'success':
        return <div className="h-4 w-4 bg-success-500 rounded-full flex items-center justify-center">
          <svg className="h-2 w-2 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </div>;
      case 'error':
        return <ExclamationTriangleIcon className="h-4 w-4 text-danger-500" />;
      default:
        return null;
    }
  };

  const getUploadStatusColor = (status) => {
    switch (status) {
      case 'uploading':
        return 'text-primary-600';
      case 'success':
        return 'text-success-600';
      case 'error':
        return 'text-danger-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragActive || dragActive
            ? 'border-primary-400 bg-primary-50'
            : 'border-gray-300 hover:border-gray-400'
        } ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <input {...getInputProps()} />
        <CloudArrowUpIcon className="mx-auto h-12 w-12 text-gray-400" />
        <div className="mt-4">
          <p className="text-lg font-medium text-gray-900">
            {isDragActive || dragActive ? 'Drop files here' : 'Upload files'}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Drag and drop files here, or click to select files
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Supports all file types • Max file size: 10MB
          </p>
        </div>
      </div>

      {/* Upload Progress */}
      {Object.keys(uploadProgress).length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="text-sm font-medium text-gray-900 mb-3">Upload Progress</h3>
          <div className="space-y-2">
            {Object.entries(uploadProgress).map(([fileName, progress]) => (
              <div key={fileName} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <DocumentIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {fileName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(progress.fileSize || 0)}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  {getUploadStatusIcon(progress.status)}
                  <span className={`text-xs font-medium ${getUploadStatusColor(progress.status)}`}>
                    {progress.status === 'uploading' && 'Uploading...'}
                    {progress.status === 'success' && 'Success'}
                    {progress.status === 'error' && 'Failed'}
                  </span>
                  
                  {progress.status === 'error' && (
                    <button
                      onClick={() => {
                        setUploadProgress(prev => {
                          const newProgress = { ...prev };
                          delete newProgress[fileName];
                          return newProgress;
                        });
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload Tips */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">File Deduplication</h3>
            <div className="mt-2 text-sm text-blue-700">
              <p>
                Our system automatically detects duplicate files and creates references instead of storing multiple copies. 
                This saves storage space and improves efficiency.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FileUpload;
