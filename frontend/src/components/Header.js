import React, { useState } from 'react';
import { 
  CloudArrowUpIcon, 
  FolderIcon, 
  UserIcon,
  ChartBarIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { userAPI, formatFileSize } from '../services/api';
import { useFiles } from '../contexts/FileContext';

const Header = () => {
  const { storageStats, refresh } = useFiles();
  const [userId, setUserId] = useState(userAPI.getUserId());
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleUserChange = (newUserId) => {
    userAPI.setUserId(newUserId);
    setUserId(newUserId);
    setShowUserMenu(false);
    refresh(); // Refresh data for new user
  };

  const getStoragePercentage = () => {
    if (!storageStats) return 0;
    // Assuming a default storage limit of 10 MB for demo purposes
    const storageLimit = 10 * 1024 * 1024; // 10 MB in bytes
    return ((storageStats.total_storage_used / storageLimit) * 100);
  };

  const getStorageColor = (percentage) => {
    if (percentage >= 90) return 'bg-danger-500';
    if (percentage >= 70) return 'bg-warning-500';
    return 'bg-success-500';
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Title */}
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <FolderIcon className="h-8 w-8 text-primary-600" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                FileHaven
              </h1>
              <p className="text-sm text-gray-500">
                Secure file management and storage
              </p>
            </div>
          </div>

          {/* Storage Stats */}
          <div className="hidden md:flex items-center space-x-6">
            {storageStats && (
              <div className="flex items-center space-x-3">
                <ChartBarIcon className="h-5 w-5 text-gray-400" />
                <div className="text-sm">
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-600">Storage:</span>
                    <span className="font-medium text-gray-900">
                      {formatFileSize(storageStats.total_storage_used)}
                    </span>
                    {storageStats.savings_percentage > 0 && (
                      <span className="text-success-600 text-xs">
                        ({storageStats.savings_percentage.toFixed(1)}% saved)
                      </span>
                    )}
                  </div>
                  <div className="w-32 bg-gray-200 rounded-full h-1.5 mt-1">
                    <div 
                      className={`h-1.5 rounded-full ${getStorageColor(getStoragePercentage())}`}
                      style={{ width: `${Math.min(getStoragePercentage(),100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            )}

            {/* Refresh Button */}
            <button
              onClick={refresh}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              title="Refresh data"
            >
              <ArrowPathIcon className="h-5 w-5" />
            </button>
          </div>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-100 transition-colors"
            >
              <UserIcon className="h-5 w-5 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">
                {userId}
              </span>
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                <div className="py-1">
                  <div className="px-4 py-2 text-sm text-gray-700 border-b border-gray-100">
                    Select User:
                  </div>
                  {['user1', 'user2', 'user3'].map((user) => (
                    <button
                      key={user}
                      onClick={() => handleUserChange(user)}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 transition-colors ${
                        userId === user ? 'bg-primary-50 text-primary-700' : 'text-gray-700'
                      }`}
                    >
                      {user}
                      {userId === user && (
                        <span className="ml-2 text-primary-600">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Storage Stats */}
      <div className="md:hidden border-t border-gray-200 px-4 py-3">
        {storageStats && (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ChartBarIcon className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-600">
                {formatFileSize(storageStats.total_storage_used)} used
              </span>
            </div>
            <div className="w-20 bg-gray-200 rounded-full h-1">
              <div 
                className={`h-1 rounded-full ${getStorageColor(getStoragePercentage())}`}
                style={{ width: `${getStoragePercentage()}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
