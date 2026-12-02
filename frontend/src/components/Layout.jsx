import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useAuth } from '../context/AuthContext';
import { FaBars } from 'react-icons/fa';

const Layout = ({ children }) => {
  const { user } = useAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <div className="app-page-background flex flex-col h-screen overflow-hidden transition-colors duration-300">
      
      {/* Navbar - Full Width at the Top */}
      <Navbar />

      {/* Workspace Wrapper: Sidebar + Main Content */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Sidebar - Sits below Navbar on Desktop, Slides over on Mobile */}
        {user && (
          <Sidebar 
            isOpen={isMobileSidebarOpen} 
            onClose={() => setIsMobileSidebarOpen(false)} 
          />
        )}

        {/* Main Content Area */}
        <main className="app-page-background flex-1 overflow-x-hidden overflow-y-auto transition-colors duration-300">
          <div className="container mx-auto px-2 sm:px-4 py-3 sm:py-4 md:py-6 bg-transparent">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Menu Trigger (Bottom Left) */}
      {user && (
        <button
          onClick={() => setIsMobileSidebarOpen(true)}
          className="md:hidden fixed bottom-6 left-6 z-50 p-4 rounded-full bg-gray-800 dark:bg-gray-700 text-white shadow-xl hover:bg-gray-900 dark:hover:bg-gray-600 transition-transform active:scale-95"
          aria-label="Open navigation"
        >
          <FaBars size={24} />
        </button>
      )}
    </div>
  );
};

export default Layout;