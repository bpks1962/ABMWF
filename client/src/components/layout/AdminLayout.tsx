import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/dashboard')) return 'District & Municipality Management';
    if (path.startsWith('/municipalities')) return 'Municipality List';
    if (path.startsWith('/bulk-entry')) return 'Bulk Year Entry';
    if (path.startsWith('/district-committees')) return 'District Committees';
    if (path.startsWith('/settings')) return 'System Settings';
    return 'ABMWF Admin Portal';
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex flex-col">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:pl-64 flex flex-col flex-1 min-w-0">
        <Header onMenuToggle={() => setSidebarOpen(true)} title={getPageTitle()} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto min-w-0">
          <Outlet />
        </main>

        <footer className="border-t border-[#E3E3E3] bg-white px-4 sm:px-6 lg:px-8 py-3 text-center sm:text-left no-print">
          <p className="text-[11px] text-[#777777]">
            © {new Date().getFullYear()} All Bengal Municipal Workmens Federation (ABMWF). Official Administrative Portal.
          </p>
        </footer>
      </div>
    </div>
  );
};
