import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: '/api',
  timeout: 30000, // 30 seconds timeout for file uploads
});

// Request interceptor to add UserId header for authentication
api.interceptors.request.use(
  (config) => {
    // Get userId from localStorage or use default
    const userId = localStorage.getItem('userId') || 'user1';
    config.headers.UserId = userId;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Handle specific error cases
      switch (error.response.status) {
        case 429:
          if (error.response.data?.message === 'Storage Quota Exceeded') {
            error.message = 'Storage quota exceeded. Please delete some files or upgrade your plan.';
          } else if (error.response.data?.message === 'Call Limit Reached') {
            error.message = 'Rate limit exceeded. Please wait a moment before trying again.';
          } else {
            error.message = 'Too many requests. Please wait before trying again.';
          }
          break;
        case 413:
          error.message = 'File too large. Please choose a smaller file.';
          break;
        case 400:
          error.message = error.response.data?.message || 'Invalid request.';
          break;
        case 404:
          error.message = 'File not found.';
          break;
        case 500:
          error.message = 'Server error. Please try again later.';
          break;
        default:
          error.message = error.response.data?.message || 'An error occurred.';
      }
    } else if (error.request) {
      error.message = 'Network error. Please check your connection.';
    } else {
      error.message = 'An unexpected error occurred.';
    }
    return Promise.reject(error);
  }
);

// File API methods
export const fileAPI = {
  // Get list of files with optional search and filtering
  getFiles: (params = {}) => api.get('/files/', { params }),
  
  // Get single file details
  getFile: (id) => api.get(`/files/${id}/`),
  
  // Upload a new file
  uploadFile: (file, originalFilename) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('original_filename', originalFilename);
    return api.post('/files/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  // Delete a file
  deleteFile: (id) => api.delete(`/files/${id}/`),
  
  // Get storage statistics
  getStorageStats: () => api.get('/files/storage_stats/'),
  
  // Get unique file types
  getFileTypes: () => api.get('/files/file_types/'),
};

// User API methods
export const userAPI = {
  // Set user ID for authentication
  setUserId: (userId) => {
    localStorage.setItem('userId', userId);
  },
  
  // Get current user ID
  getUserId: () => {
    return localStorage.getItem('userId') || 'user1';
  },
  
  // Clear user ID
  clearUserId: () => {
    localStorage.removeItem('userId');
  },
};

// Utility functions
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getFileIcon = (fileType) => {
  if (fileType.includes('image/')) return '🖼️';
  if (fileType.includes('video/')) return '🎥';
  if (fileType.includes('audio/')) return '🎵';
  if (fileType.includes('text/')) return '📄';
  if (fileType.includes('application/pdf')) return '📕';
  if (fileType.includes('application/zip') || fileType.includes('application/x-zip-compressed')) return '📦';
  if (fileType.includes('application/json')) return '📋';
  if (fileType.includes('application/xml')) return '📄';
  return '📁';
};

export default api;
