import React from 'react';
import { 
  FolderIcon, 
  ChartBarIcon, 
  CloudArrowUpIcon 
} from '@heroicons/react/24/outline';

const Navigation = ({ activeTab, onTabChange }) => {
  const tabs = [
    {
      id: 'files',
      name: 'Files',
      icon: FolderIcon,
      description: 'View and manage your files',
    },
    {
      id: 'upload',
      name: 'Upload',
      icon: CloudArrowUpIcon,
      description: 'Upload new files',
    },
    {
      id: 'stats',
      name: 'Statistics',
      icon: ChartBarIcon,
      description: 'View storage statistics',
    },
  ];

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`group relative py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  isActive
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <Icon 
                    className={`h-5 w-5 ${
                      isActive ? 'text-primary-600' : 'text-gray-400 group-hover:text-gray-500'
                    }`} 
                  />
                  <span>{tab.name}</span>
                </div>
                
                {/* Active indicator */}
                {isActive && (
                  <div className="absolute inset-x-0 -bottom-px h-px bg-primary-500"></div>
                )}
                
                {/* Tooltip */}
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                  {tab.description}
                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
