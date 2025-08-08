import React, { useState, useEffect } from 'react';
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowsUpDownIcon,
  EyeIcon,
  TrashIcon,
  DocumentIcon,
  ArrowDownTrayIcon,
  LinkIcon
} from '@heroicons/react/24/outline';
import { useFiles } from '../contexts/FileContext';
import { formatFileSize, formatDate, getFileIcon } from '../services/api';

const FileList = () => {
  const { 
    files, 
    fileTypes,
    loading, 
    searchTerm, 
    filters, 
    sortBy, 
    sortOrder,
    setSearchTerm, 
    setFilters, 
    setSort, 
    clearFilters,
    deleteFile,
  } = useFiles();

  const [showFilters, setShowFilters] = useState(false);
  const [localSearchTerm, setLocalSearchTerm] = useState(searchTerm);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(localSearchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [localSearchTerm]);

  // Update search term when debounced value changes
  useEffect(() => {
    setSearchTerm(debouncedSearchTerm);
  }, [debouncedSearchTerm, setSearchTerm]);

  // Update local search term when context search term changes
  useEffect(() => {
    setLocalSearchTerm(searchTerm);
  }, [searchTerm]);

  const handleDelete = async (fileId, fileName) => {
    if (window.confirm(`Are you sure you want to delete "${fileName}"?`)) {
      try {
        await deleteFile(fileId);
      } catch (error) {
        // Error is already handled in the context
      }
    }
  };

  const handleSort = (field) => {
    const newOrder = sortBy === field && sortOrder === 'asc' ? 'desc' : 'asc';
    setSort(field, newOrder);
  };

  const getSortIcon = (field) => {
    if (sortBy !== field) return <ArrowsUpDownIcon className="h-4 w-4 text-gray-400" />;
    return sortOrder === 'asc' 
      ? <ArrowsUpDownIcon className="h-4 w-4 text-primary-600 rotate-180" />
      : <ArrowsUpDownIcon className="h-4 w-4 text-primary-600" />;
  };

  const hasActiveFilters = () => {
    return Object.values(filters).some(value => value !== '') || searchTerm !== '';
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search files..."
                value={localSearchTerm}
                onChange={(e) => setLocalSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>

          {/* Filter Toggle */}
          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`btn-secondary flex items-center space-x-2 ${
                showFilters ? 'bg-primary-50 border-primary-300 text-primary-700' : ''
              }`}
            >
              <FunnelIcon className="h-4 w-4" />
              <span>Filters</span>
            </button>

            {hasActiveFilters() && (
              <button
                onClick={clearFilters}
                className="btn-secondary text-danger-600 hover:text-danger-700"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Min Size (bytes)
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={filters.minSize}
                  onChange={(e) => setFilters({ minSize: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Max Size (bytes)
                </label>
                <input
                  type="number"
                  placeholder="1000000"
                  value={filters.maxSize}
                  onChange={(e) => setFilters({ maxSize: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  File Type
                </label>
                <select
                  value={filters.fileType}
                  onChange={(e) => setFilters({ fileType: e.target.value })}
                  className="input"
                >
                  <option value="">All Types</option>
                  {fileTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* File List */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-gray-500">Loading files...</p>
          </div>
        ) : files.length === 0 ? (
          <div className="p-8 text-center">
            <DocumentIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No files found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {hasActiveFilters() 
                ? 'Try adjusting your search or filters.'
                : 'Get started by uploading your first file.'
              }
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    File
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('size')}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Size</span>
                      {getSortIcon('size')}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('uploaded_at')}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Uploaded</span>
                      {getSortIcon('uploaded_at')}
                    </div>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {files.map((file) => (
                  <tr key={file.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center">
                          <span className="text-2xl">{getFileIcon(file.file_type)}</span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {file.original_filename}
                          </div>
                          <div className="text-sm text-gray-500">
                            ID: {file.id.slice(0, 8)}...
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatFileSize(file.size)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(file.uploaded_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {file.file_type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {file.is_reference ? (
                        <span className="badge-info flex items-center space-x-1">
                          <LinkIcon className="h-3 w-3" />
                          <span>Reference</span>
                        </span>
                      ) : (
                        <span className="badge-success">Original</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-3">
                        {/* Download Link (with original filename) */}
                        <a
                          href={file.file}
                          download={file.original_filename} // <-- This is the magic attribute
                          className="text-primary-600 hover:text-primary-900"
                          title={`Download ${file.original_filename}`}
                        >
                          <ArrowDownTrayIcon className="h-5 w-5" />
                        </a>
                        <button
                          onClick={() => handleDelete(file.id, file.original_filename)}
                          className="text-danger-600 hover:text-danger-900"
                          title="Delete file"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Results Summary */}
      {files.length > 0 && (
        <div className="text-sm text-gray-500 text-center">
          Showing {files.length} file{files.length !== 1 ? 's' : ''}
          {hasActiveFilters() && ' (filtered)'}
        </div>
      )}
    </div>
  );
};

export default FileList;
