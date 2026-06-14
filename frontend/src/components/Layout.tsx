import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useFilters } from '../context/FilterContext';
import { Filter, RotateCcw } from 'lucide-react';

export const Layout: React.FC = () => {
  const location = useLocation();
  const { filters, setFilters, metadata, resetFilters } = useFilters();

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/': return 'Dashboard Overview';
      case '/products': return 'Product Portfolio Performance';
      case '/geography': return 'Geographical Distribution Analysis';
      case '/time': return 'Fiscal Time Series Trends';
      case '/upload': return 'Dimension Data Ingestion';
      default: return 'Sales Analytics Dashboard';
    }
  };

  const showFilters = location.pathname !== '/upload';

  const handleFilterChange = (key: keyof typeof filters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      // If region changes, reset country to keep selections consistent
      ...(key === 'region' ? { country: '' } : {})
    }));
  };

  // Filter countries list by selected region if a region is active
  const filteredCountries = filters.region
    ? metadata.countries // Note: we can keep it simple or filter country mapping.
      // Since it's dynamic metadata, displaying the full list or letting the backend handle it is standard.
      // We will show all countries, but the backend will resolve intersections.
    : metadata.countries;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-50 dark:bg-darkbg-100 text-gray-900 dark:text-gray-100 transition-colors duration-200">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Layout Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header Navbar */}
        <Navbar title={getPageTitle()} />

        {/* Global Collapsible/Persistent Filters Bar */}
        {showFilters && (
          <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors duration-200">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
                <Filter size={14} />
                <span>Filters:</span>
              </div>

              {/* Date Filters */}
              <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-800/40 p-1 rounded-lg border border-gray-200/50 dark:border-slate-800/50">
                <input
                  type="date"
                  min={metadata.dateRange.minDate}
                  max={metadata.dateRange.maxDate}
                  value={filters.startDate || ''}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  className="bg-transparent text-xs font-semibold px-2 py-1 outline-none text-gray-700 dark:text-slate-350"
                />
                <span className="text-[10px] text-gray-400 font-bold uppercase">To</span>
                <input
                  type="date"
                  min={metadata.dateRange.minDate}
                  max={metadata.dateRange.maxDate}
                  value={filters.endDate || ''}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  className="bg-transparent text-xs font-semibold px-2 py-1 outline-none text-gray-700 dark:text-slate-350"
                />
              </div>

              {/* Region Selector */}
              <select
                value={filters.region || ''}
                onChange={(e) => handleFilterChange('region', e.target.value)}
                className="bg-gray-50 dark:bg-slate-800/40 text-xs font-semibold px-3 py-2 rounded-lg border border-gray-200/50 dark:border-slate-800/50 outline-none text-gray-700 dark:text-slate-350 cursor-pointer hover:border-gray-300 dark:hover:border-slate-700"
              >
                <option value="">All Regions</option>
                {metadata.regions.map(r => <option key={r} value={r}>{r}</option>)}
              </select>

              {/* Country Selector */}
              <select
                value={filters.country || ''}
                onChange={(e) => handleFilterChange('country', e.target.value)}
                className="bg-gray-50 dark:bg-slate-800/40 text-xs font-semibold px-3 py-2 rounded-lg border border-gray-200/50 dark:border-slate-800/50 outline-none text-gray-700 dark:text-slate-350 cursor-pointer hover:border-gray-300 dark:hover:border-slate-700"
              >
                <option value="">All Countries</option>
                {filteredCountries.map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              {/* Franchise Selector */}
              <select
                value={filters.franchise || ''}
                onChange={(e) => handleFilterChange('franchise', e.target.value)}
                className="bg-gray-50 dark:bg-slate-800/40 text-xs font-semibold px-3 py-2 rounded-lg border border-gray-200/50 dark:border-slate-800/50 outline-none text-gray-700 dark:text-slate-350 cursor-pointer hover:border-gray-300 dark:hover:border-slate-700"
              >
                <option value="">All Franchises</option>
                {metadata.franchises.map(f => <option key={f} value={f}>{f}</option>)}
              </select>

              {/* Brand Family Selector */}
              <select
                value={filters.brandFamily || ''}
                onChange={(e) => handleFilterChange('brandFamily', e.target.value)}
                className="bg-gray-50 dark:bg-slate-800/40 text-xs font-semibold px-3 py-2 rounded-lg border border-gray-200/50 dark:border-slate-800/50 outline-none text-gray-700 dark:text-slate-350 cursor-pointer hover:border-gray-300 dark:hover:border-slate-700"
              >
                <option value="">All Brand Families</option>
                {metadata.brandFamilies.map(bf => <option key={bf} value={bf}>{bf}</option>)}
              </select>
            </div>

            {/* Reset Filter Button */}
            <div className="flex items-center gap-2">
              <button
                onClick={resetFilters}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800/80 transition-colors"
                title="Reset all filters"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        {/* Content Area Outlet */}
        <main className="flex-1 overflow-y-auto bg-gray-50/50 dark:bg-darkbg-250 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
export default Layout;
