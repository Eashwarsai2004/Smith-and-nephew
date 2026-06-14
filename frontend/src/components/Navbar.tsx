import React from 'react';
import { User, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

interface NavbarProps {
  title: string;
}

export const Navbar: React.FC<NavbarProps> = ({ title }) => {
  const { user } = useAuth();

  const getTodayDateString = () => {
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'short', 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    };
    return new Date().toLocaleDateString('en-US', options);
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between px-8 z-10">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white transition-all duration-200">
          {title}
        </h2>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-6">
        {/* Date Display */}
        <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-800/40 px-3.5 py-1.5 rounded-full border border-gray-200/50 dark:border-slate-800/50">
          <Calendar size={14} />
          <span>{getTodayDateString()}</span>
        </div>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Vertical Divider */}
        <div className="h-6 w-px bg-gray-200 dark:bg-slate-850"></div>

        {/* User Card */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-brand-500/10 dark:bg-brand-500/20 text-brand-500 dark:text-brand-400 flex items-center justify-center border border-brand-500/20">
            <User size={16} />
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-bold text-gray-900 dark:text-white leading-tight">
              {user?.username || 'Guest Administrator'}
            </p>
            <p className="text-[10px] text-gray-400 dark:text-slate-500 font-medium leading-none mt-0.5">
              {user?.email || 'admin@dashboard.com'}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
export default Navbar;
