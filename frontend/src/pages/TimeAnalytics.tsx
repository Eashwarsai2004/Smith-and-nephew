import React, { useEffect, useState } from 'react';
import { useFilters } from '../context/FilterContext';
import api from '../services/api';
import { exportDivToPdf, exportDataToCsv } from '../services/export';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { Clock, Download, TrendingUp } from 'lucide-react';

export const TimeAnalytics: React.FC = () => {
  const { filters } = useFilters();
  
  const [groupby, setGroupby] = useState<'month' | 'quarter' | 'year'>('month');
  const [trendData, setTrendData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTrend() {
      setLoading(true);
      try {
        const res = await api.getSalesTrend(filters, groupby);
        setTrendData(res);
      } catch (err) {
        console.error('Failed to load time series trends:', err);
      } finally {
        setLoading(false);
      }
    }
    loadTrend();
  }, [filters, groupby]);

  const handlePdfExport = () => {
    exportDivToPdf('time-analytics-container', 'S-N-Time-Series-Report.pdf');
  };

  const handleCsvExport = () => {
    if (trendData.length === 0) return;
    const exportRows = trendData.map(t => ({
      Period: t.period,
      Sales: t.sales,
      Margin: t.margin,
      GrowthPct: t.growthPercent
    }));
    exportDataToCsv(exportRows, ['Period', 'Sales ($)', 'Margin ($)', 'Period-over-Period Growth (%)'], `Sales-Trend-by-${groupby}.csv`);
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm font-semibold text-slate-400">Loading Time Series Analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div id="time-analytics-container" className="space-y-8 p-1">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white transition-colors duration-250">
            Temporal Performance
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
            Trace sales growth and profit margins across standard months, quarters, and full fiscal periods.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Toggle Grouping */}
          <div className="flex items-center bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-1 rounded-xl shadow-sm text-xs font-bold">
            {(['month', 'quarter', 'year'] as const).map(g => (
              <button
                key={g}
                onClick={() => setGroupby(g)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-colors duration-150 cursor-pointer ${
                  groupby === g 
                    ? 'bg-brand-500 text-white' 
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <button
            onClick={handleCsvExport}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-xs font-bold text-gray-700 dark:text-slate-350 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
          
          <button
            onClick={handlePdfExport}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-xs font-bold text-white rounded-xl transition-colors shadow-lg shadow-brand-500/25 cursor-pointer"
          >
            <Download size={14} />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 gap-8">
        {/* Revenue Growth Over Time */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm">
          <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6">
            <TrendingUp size={16} className="text-brand-500" />
            <span className="capitalize">Sales &amp; Margins ({groupby}ly view)</span>
          </h4>
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
                <XAxis 
                  dataKey="period" 
                  tickLine={false} 
                  axisLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                  tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                <Bar dataKey="sales" name="Sales Revenue" fill="#0e8ce4" radius={[6, 6, 0, 0]} barSize={groupby === 'year' ? 80 : groupby === 'quarter' ? 50 : 25} />
                <Bar dataKey="margin" name="Gross Margin" fill="#10b981" radius={[6, 6, 0, 0]} barSize={groupby === 'year' ? 80 : groupby === 'quarter' ? 50 : 25} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Growth Trend (Line Chart) */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm">
          <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6">
            <Clock size={16} className="text-brand-500" />
            <span>Period-over-Period Revenue Growth Rate (%)</span>
          </h4>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData.slice(1)} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
                <XAxis 
                  dataKey="period" 
                  tickLine={false} 
                  axisLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip formatter={(value) => `${Number(value).toFixed(2)}%`} />
                <Line type="monotone" dataKey="growthPercent" name="Growth Rate" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
export default TimeAnalytics;
