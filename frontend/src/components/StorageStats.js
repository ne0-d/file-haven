import React from 'react';
import { 
  ChartBarIcon, 
  DocumentIcon,
  ArrowTrendingDownIcon,
  CloudIcon
} from '@heroicons/react/24/outline';
import { useFiles } from '../contexts/FileContext';
import { formatFileSize } from '../services/api';

const StorageStats = () => {
  const { storageStats } = useFiles();

  if (!storageStats) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6"></div>
            <div className="h-3 bg-gray-200 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  const getStoragePercentage = () => {
    // Assuming a default storage limit of 1GB for demo purposes
    const storageLimit = 1024 * 1024 * 1024; // 1GB in bytes
    return Math.min((storageStats.total_storage_used / storageLimit) * 100, 100);
  };

  const currentPercentage = getStoragePercentage();

  // FIX 1: This function will now be used on the main stat card.
  // It returns classes for both text and background color.
  const getStatusColorClasses = (percentage) => {
    if (percentage >= 90) return 'text-danger-600 bg-danger-50';
    if (percentage >= 70) return 'text-warning-600 bg-warning-50';
    return 'text-primary-600 bg-primary-50'; // Default is primary color
  };

  // FIX 2: Create a dedicated helper for the progress bar fill color.
  // This is cleaner than the long ternary operator.
  const getProgressBarColor = (percentage) => {
    if (percentage >= 90) return 'bg-danger-500';
    if (percentage >= 70) return 'bg-warning-500';
    return 'bg-success-500';
  };

  const stats = [
    {
      id: 'physical',
      name: 'Physical Space Used',
      value: formatFileSize(storageStats.total_storage_used),
      icon: CloudIcon,
      // We will apply color dynamically below
    },
    {
      id: 'potential',
      name: 'Potential Usage (No Deduplication)',
      value: formatFileSize(storageStats.original_storage_used),
      icon: DocumentIcon,
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
    },
    {
      id: 'savings',
      name: 'Storage Saved by Deduplication',
      value: formatFileSize(storageStats.storage_savings),
      icon: ArrowTrendingDownIcon,
      color: 'text-success-600',
      bgColor: 'bg-success-50',
      showPercentage: true,
      percentage: storageStats.savings_percentage,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat) => {
          // FIX 3: Apply the dynamic color classes to the 'Physical Space Used' card.
          const isPhysicalStat = stat.id === 'physical';
          const dynamicColorClasses = isPhysicalStat ? getStatusColorClasses(currentPercentage) : `${stat.color} ${stat.bgColor}`;

          return (
            <div key={stat.id} className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center">
                <div className={`flex-shrink-0 p-2 rounded-lg ${dynamicColorClasses}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">{stat.name}</p>
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                  {stat.showPercentage && stat.percentage > 0 && (
                    <p className="text-sm text-success-600">
                      {stat.percentage.toFixed(1)}% saved
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Storage Usage Bar */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Storage Usage</h3>
          <div className="flex items-center space-x-2">
            <ChartBarIcon className="h-5 w-5 text-gray-400" />
            <span className="text-sm text-gray-500">
              {currentPercentage.toFixed(1)}% used
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="w-full bg-gray-200 rounded-full h-3">
            {/* FIX 4: Cleaned up the progress bar to use the new helper function */}
            <div 
              className={`h-3 rounded-full transition-all duration-300 ${getProgressBarColor(currentPercentage)}`}
              style={{ width: `${currentPercentage}%` }}
            ></div>
          </div>
          
          <div className="flex justify-between text-sm text-gray-600">
            <span>0 GB</span>
            <span>1 GB</span>
          </div>
        </div>

        {/* Storage Limit Warning */}
        {currentPercentage >= 90 && (
          <div className="mt-4 p-3 bg-danger-50 border border-danger-200 rounded-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-danger-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-danger-800">
                  Storage limit nearly reached
                </h3>
                <div className="mt-2 text-sm text-danger-700">
                  <p>
                    You're using {currentPercentage.toFixed(1)}% of your storage limit. 
                    Consider deleting some files or upgrading your plan.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Deduplication Benefits */}
      {storageStats.savings_percentage > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="p-2 bg-blue-100 rounded-lg">
                <ArrowTrendingDownIcon className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-blue-900">
                Deduplication Benefits
              </h3>
              <p className="text-blue-700 mt-1">
                Our intelligent deduplication system has saved you{' '}
                <span className="font-semibold">
                  {formatFileSize(storageStats.storage_savings)} ({storageStats.savings_percentage.toFixed(1)}%)
                </span>{' '}
                of storage space by eliminating duplicate files.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StorageStats;