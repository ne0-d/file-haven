import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { fileAPI } from '../services/api';
import toast from 'react-hot-toast';

// Initial state
const initialState = {
  files: [],
  fileTypes: [],
  storageStats: null,
  loading: false,
  error: null,
  searchTerm: '',
  filters: {
    minSize: '',
    maxSize: '',
    fileType: '',
  },
  sortBy: 'uploaded_at',
  sortOrder: 'desc',
};

// Action types
const ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_FILES: 'SET_FILES',
  SET_FILE_TYPES: 'SET_FILE_TYPES',
  ADD_FILE: 'ADD_FILE',
  REMOVE_FILE: 'REMOVE_FILE',
  UPDATE_FILE: 'UPDATE_FILE',
  SET_STORAGE_STATS: 'SET_STORAGE_STATS',
  SET_SEARCH_TERM: 'SET_SEARCH_TERM',
  SET_FILTERS: 'SET_FILTERS',
  SET_SORT: 'SET_SORT',
  CLEAR_ERROR: 'CLEAR_ERROR',
  UPDATE_STORAGE_ON_UPLOAD: 'UPDATE_STORAGE_ON_UPLOAD',
  UPDATE_STORAGE_ON_DELETE: 'UPDATE_STORAGE_ON_DELETE',
};

// Reducer function
const fileReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload };
    
    case ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, loading: false };
    
    case ACTIONS.CLEAR_ERROR:
      return { ...state, error: null };
    
    case ACTIONS.SET_FILES:
      return { ...state, files: action.payload, loading: false };

    case ACTIONS.SET_FILE_TYPES: 
      return { ...state, fileTypes: action.payload };
    
    case ACTIONS.ADD_FILE:
      return { 
        ...state, 
        files: [action.payload, ...state.files],
        loading: false 
      };
    
    case ACTIONS.REMOVE_FILE:
      return {
        ...state,
        files: state.files.filter(file => file.id !== action.payload),
        loading: false,
      };
    
    case ACTIONS.UPDATE_FILE:
      return {
        ...state,
        files: state.files.map(file => 
          file.id === action.payload.id ? action.payload : file
        ),
        loading: false,
      };
    
    case ACTIONS.SET_STORAGE_STATS:
      return { ...state, storageStats: action.payload };
    
    case ACTIONS.SET_SEARCH_TERM:
      return { ...state, searchTerm: action.payload };
    
    case ACTIONS.SET_FILTERS:
      return { ...state, filters: { ...state.filters, ...action.payload } };
    
    case ACTIONS.SET_SORT:
      return { 
        ...state, 
        sortBy: action.payload.sortBy,
        sortOrder: action.payload.sortOrder,
      };

    case ACTIONS.UPDATE_STORAGE_ON_UPLOAD: {
      if (!state.storageStats) return state; // Safety check
      const { newFile } = action.payload;

      const newStats = { ...state.storageStats };
      
      // Update original storage (what it would be without deduplication)
      newStats.original_storage_used += newFile.size;
      
      // Only update physical storage if the file is NOT a duplicate reference
      if (!newFile.is_reference) {
        newStats.total_storage_used += newFile.size;
      }
      
      // Recalculate savings
      newStats.storage_savings = newStats.original_storage_used - newStats.total_storage_used;
      newStats.savings_percentage = newStats.original_storage_used > 0 
        ? (newStats.storage_savings / newStats.original_storage_used * 100) 
        : 0;

      return { ...state, storageStats: newStats };
    }

    case ACTIONS.UPDATE_STORAGE_ON_DELETE: {
      if (!state.storageStats) return state; // Safety check
      const { deletedFile } = action.payload;

      const newStats = { ...state.storageStats };

      // Update original storage
      newStats.original_storage_used -= deletedFile.size;

      // Only update physical storage if the file was NOT a reference
      // And if it was the last reference (which we have to assume for now)
      // Note: This part is a slight approximation, as the frontend doesn't know
      // if it was the *last* reference. The backend knows the truth. Re-fetching
      // on delete might still be the most accurate, but for speed, we approximate.
      if (!deletedFile.is_reference) {
        newStats.total_storage_used -= deletedFile.size;
      }
      
      // Recalculate savings
      newStats.storage_savings = newStats.original_storage_used - newStats.total_storage_used;
      newStats.savings_percentage = newStats.original_storage_used > 0 
        ? (newStats.storage_savings / newStats.original_storage_used * 100) 
        : 0;

      return { ...state, storageStats: newStats };
    }
    
    default:
      return state;
  }
};

// Create context
const FileContext = createContext();

// Provider component
export const FileProvider = ({ children }) => {
  const [state, dispatch] = useReducer(fileReducer, initialState);

  // Stabilize the loadFiles function with useCallback.
  // It will now only be re-created if its dependencies (the state for filters/search) change.
  const loadFiles = useCallback(async () => {
    try {
      dispatch({ type: ACTIONS.SET_LOADING, payload: true });
      dispatch({ type: ACTIONS.CLEAR_ERROR });

      const params = {
        search: state.searchTerm,
        file_type: state.filters.fileType,
        min_size: state.filters.minSize,
        max_size: state.filters.maxSize,
        // The backend doesn't support sorting via API query param in the current setup, so it's omitted.
      };

      // Remove empty filter values so they aren't sent to the API
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null || params[key] === undefined) {
          delete params[key];
        }
      });

      const response = await fileAPI.getFiles(params);
      dispatch({ type: ACTIONS.SET_FILES, payload: response.data.results || response.data });
    } catch (error) {
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
      toast.error(error.message);
    }
  }, [state.searchTerm, state.filters.fileType, state.filters.minSize, state.filters.maxSize]); // Dependencies for useCallback

  const loadFileTypes = useCallback(async () => {
    try {
      const response = await fileAPI.getFileTypes();
      dispatch({ type: ACTIONS.SET_FILE_TYPES, payload: response.data });
    } catch (error) {
      console.error("Failed to load file types:", error);
    }
  }, []);

  // Also wrap other functions for consistency and to prevent future bugs
  const loadStorageStats = useCallback(async () => {
    try {
      const response = await fileAPI.getStorageStats();
      dispatch({ type: ACTIONS.SET_STORAGE_STATS, payload: response.data });
    } catch (error) {
      // Don't toast this error, as it's less critical for the user experience
      console.error('Failed to load storage stats:', error);
    }
  }, []);

  // Re-run the effect to load files whenever the 'loadFiles' function changes.
  // Since 'loadFiles' now depends on the filters, this will automatically re-fetch data
  // when a filter or search term is applied.
  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  // This effect can run independently on mount to load stats
  useEffect(() => {
    loadStorageStats();
    loadFileTypes();
  }, [loadStorageStats, loadFileTypes]);
  
  const uploadFile = useCallback(async (file) => {
    try {
      dispatch({ type: ACTIONS.SET_LOADING, payload: true });
      dispatch({ type: ACTIONS.CLEAR_ERROR });

      const response = await fileAPI.uploadFile(file, file.name);
      const uploadedFile = response.data;
      
      dispatch({ type: ACTIONS.ADD_FILE, payload: uploadedFile });
      dispatch({ type: ACTIONS.UPDATE_STORAGE_ON_UPLOAD, payload: { newFile: uploadedFile } });

      await loadFileTypes();
      await loadStorageStats(); // Refresh storage stats after upload
      
      toast.success(
        uploadedFile.is_reference 
          ? 'File uploaded (deduplicated)'
          : 'File uploaded successfully'
      );
      
      return uploadedFile;
    } catch (error) {
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
      toast.error(error.message);
      throw error;
    }
  }, [loadStorageStats, loadFileTypes]);

  const deleteFile = useCallback(async (fileId) => {
    const fileToDelete = state.files.find(f => f.id === fileId);
    if (!fileToDelete) return;
    try {
      dispatch({ type: ACTIONS.SET_LOADING, payload: true });
      dispatch({ type: ACTIONS.CLEAR_ERROR });

      await fileAPI.deleteFile(fileId);
      dispatch({ type: ACTIONS.REMOVE_FILE, payload: fileId });
      dispatch({ type: ACTIONS.UPDATE_STORAGE_ON_DELETE, payload: { deletedFile: fileToDelete } });
      await loadFileTypes();
      await loadStorageStats(); // Refresh storage stats after delete
      
      toast.success('File deleted successfully');
    } catch (error) {
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
      toast.error(error.message);
      throw error;
    }
  }, [state.files, loadStorageStats, loadFileTypes]);

  // These functions just dispatch state changes, they don't need useCallback
  const setSearchTerm = (term) => {
    dispatch({ type: ACTIONS.SET_SEARCH_TERM, payload: term });
  };

  const setFilters = (filters) => {
    dispatch({ type: ACTIONS.SET_FILTERS, payload: filters });
  };

  const setSort = (sortBy, sortOrder) => {
    dispatch({ type: ACTIONS.SET_SORT, payload: { sortBy, sortOrder } });
  };

  const clearFilters = () => {
    dispatch({ type: ACTIONS.SET_FILTERS, payload: initialState.filters });
    dispatch({ type: ACTIONS.SET_SEARCH_TERM, payload: '' });
  };

  // Refresh data by calling the memoized functions
  const refresh = useCallback(() => {
    toast.success('Refreshing data...');
    loadFiles();
    loadStorageStats();
  }, [loadFiles, loadStorageStats]);

  const value = {
    ...state,
    loadFiles,
    loadStorageStats,
    uploadFile,
    deleteFile,
    setSearchTerm,
    setFilters,
    setSort,
    clearFilters,
    refresh,
  };

  return (
    <FileContext.Provider value={value}>
      {children}
    </FileContext.Provider>
  );
};

// Custom hook to use the file context
export const useFiles = () => {
  const context = useContext(FileContext);
  if (!context) {
    throw new Error('useFiles must be used within a FileProvider');
  }
  return context;
};