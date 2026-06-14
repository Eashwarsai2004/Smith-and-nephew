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
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { MapPin, Download, Globe2, Activity } from 'lucide-react';

export const GeographyAnalytics: React.FC = () => {
  const { filters } = useFilters();
  
  const [geoData, setGeoData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadGeo() {
      setLoading(true);
      try {
        const res = await api.getGeographySummary(filters);
        setGeoData(res);
      } catch (err) {
        console.error('Failed to load geography analytics:', err);
      } finally {
        setLoading(false);
      }
    }
    loadGeo();
  }, [filters]);

  const handlePdfExport = () => {
    exportDivToPdf('geography-analytics-container', 'S-N-Geography-Report.pdf');
  };

  const handleCsvExport = () => {
    if (!geoData) return;
    const countries = geoData.byCountry.map((c: any) => ({
      Country: c.country,
      Sales: c.sales,
      Margin: c.margin
    }));
    exportDataToCsv(countries, ['Country', 'Sales ($)', 'Margin ($)'], 'Country-Sales-Spread.csv');
  };

  const COLORS = ['#0e8ce4', '#38a7f8', '#7cc8fb', '#bae2fd', '#e0effe'];

  if (loading) {
    return (
      <div className="flex h-[60vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm font-semibold text-slate-400">Loading Geography Metrics...</p>
        </div>
      </div>
    );
  }

  return (
    <div id="geography-analytics-container" className="space-y-8 p-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white transition-colors duration-250">
            Geographic Territories
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
            Trace sales distributions across regional teams, country operations, and localized clusters.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleCsvExport}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-xs font-bold text-gray-700 dark:text-slate-350 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
          >
            <Download size={14} />
            <span>Export Country CSV</span>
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

      {/* Grid: Donut and Clusters */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Region Share Donut */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6">
              <Globe2 size={16} className="text-brand-500" />
              <span>Regional Share Breakdown</span>
            </h4>
            
            <div className="h-[210px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={geoData?.byRegion || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="sales"
                    nameKey="region"
                  >
                    {(geoData?.byRegion || []).map((_entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {(geoData?.byRegion || []).map((r: any, idx: number) => (
              <div key={r.region} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                  <span className="font-bold text-gray-700 dark:text-slate-350">{r.region}</span>
                </div>
                <div className="text-right font-semibold">
                  <span className="text-gray-900 dark:text-white">${r.sales.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                  <span className="text-gray-400 dark:text-slate-500 ml-1.5">({r.sharePercent.toFixed(1)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cluster Sales (Bar Chart) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm">
          <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6">
            <Activity size={16} className="text-brand-500" />
            <span>Top Performing Clusters</span>
          </h4>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(geoData?.byCluster || []).slice(0, 8)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
                <XAxis 
                  dataKey="cluster" 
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
                <Bar dataKey="sales" name="Sales" fill="#0e8ce4" radius={[6, 6, 0, 0]} barSize={35} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Country Table */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm">
        <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-5">
          <MapPin size={18} className="text-brand-500" />
          <span>Full Country Breakdown</span>
        </h4>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-slate-800 text-gray-400 dark:text-slate-500 font-bold uppercase">
                <th className="pb-3 font-bold">Country</th>
                <th className="pb-3 font-bold text-right">Revenue ($)</th>
                <th className="pb-3 font-bold text-right">Gross Margin ($)</th>
                <th className="pb-3 font-bold text-right">Margin Efficiency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-850">
              {(geoData?.byCountry || []).map((c: any) => {
                const efficiency = c.sales > 0 ? (c.margin / c.sales) * 100 : 0;
                return (
                  <tr key={c.country} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 font-extrabold text-gray-900 dark:text-white">{c.country}</td>
                    <td className="py-3.5 text-right font-extrabold text-gray-950 dark:text-white">
                      ${c.sales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 text-right font-bold text-emerald-500">
                      ${c.margin.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 text-right font-semibold text-gray-500 dark:text-slate-400">
                      {efficiency.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default GeographyAnalytics;
