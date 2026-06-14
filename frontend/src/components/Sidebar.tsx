import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  Globe2, 
  Clock, 
  UploadCloud, 
  LogOut, 
  Activity
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { logout } = useAuth();

  const links = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/products', label: 'Products', icon: Package },
    { to: '/geography', label: 'Geography', icon: Globe2 },
    { to: '/time', label: 'Time Trends', icon: Clock },
    { to: '/upload', label: 'Ingest Data', icon: UploadCloud },
  ];

  return (
    <aside className="w-64 flex-shrink-0 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 flex flex-col h-full z-20">
      {/* Brand Header */}
      <div className="h-16 px-6 border-b border-gray-200 dark:border-slate-800 flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-brand-500 flex items-center justify-center text-white shadow-md shadow-brand-500/30">
          <Activity size={18} className="animate-pulse" />
        </div>
        <div>
          <h1 className="font-extrabold text-sm tracking-tight text-gray-900 dark:text-white uppercase">
            Smith &amp; Nephew
          </h1>
          <p className="text-[10px] text-gray-500 dark:text-slate-400 font-semibold tracking-wider uppercase">
            Sales Analytics
          </p>
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {links.map(link => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/25'
                    : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-800/60'
                }`
              }
            >
              <Icon size={18} />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Logout Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-slate-800">
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors duration-150"
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};
export default Sidebar;
