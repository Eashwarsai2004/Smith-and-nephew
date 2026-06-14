import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative flex items-center justify-center h-10 w-10 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-white transition-all duration-200 outline-none focus:ring-2 focus:ring-brand-500/50"
      aria-label="Toggle dark/light mode"
    >
      <div className="relative h-5 w-5">
        <span
          className={`absolute inset-0 transform transition-transform duration-300 ${
            theme === 'dark' ? 'rotate-90 scale-0' : 'rotate-0 scale-100'
          }`}
        >
          <Sun size={20} />
        </span>
        <span
          className={`absolute inset-0 transform transition-transform duration-300 ${
            theme === 'dark' ? 'rotate-0 scale-100' : '-rotate-90 scale-0'
          }`}
        >
          <Moon size={20} />
        </span>
      </div>
    </button>
  );
};
export default ThemeToggle;
