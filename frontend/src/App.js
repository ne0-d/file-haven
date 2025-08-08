import React, { useState, useEffect } from 'react';
import { FileProvider, useFiles } from './contexts/FileContext';
import Header from './components/Header';
import Navigation from './components/Navigation';
import FileList from './components/FileList';
import FileUpload from './components/FileUpload';
import StorageStats from './components/StorageStats';

const AppContent = () => {
  const [activeTab, setActiveTab] = useState('files');
  const { loadFiles } = useFiles();

  // Load files when switching to files tab
  useEffect(() => {
    if (activeTab === 'files') {
      loadFiles();
    }
  }, [activeTab, loadFiles]);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'files':
        return <FileList />;
      case 'upload':
        return <FileUpload />;
      case 'stats':
        return <StorageStats />;
      default:
        return <FileList />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderTabContent()}
      </main>
    </div>
  );
};

const App = () => {
  return (
    <FileProvider>
      <AppContent />
    </FileProvider>
  );
};

export default App;
