import React, { useEffect, useState } from 'react';
import { useFilters } from '../context/FilterContext';
import api from '../services/api';
import KPICard from '../components/KPICard';
import { exportDivToPdf, exportDataToCsv } from '../services/export';
import { 
  DollarSign, 
  ShoppingCart, 
  Percent, 
  Coins, 
  Download, 
  TrendingUp, 
  MapPin, 
  Package
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export const Dashboard: React.FC = () => {
  const { filters } = useFilters();
  
  const [kpis, setKpis] = useState<any>(null);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [geoData, setGeoData] = useState<any>(null);
  const [topSkus, setTopSkus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [kpiRes, trendRes, geoRes, skuRes] = await Promise.all([
          api.getKPIs(filters),
          api.getSalesTrend(filters, 'month'),
          api.getGeographySummary(filters),
          api.getSKUs(filters, 1, 5, '', 'salesAmount', 'desc')
        ]);
        
        setKpis(kpiRes);
        setTrendData(trendRes);
        setGeoData(geoRes);
        setTopSkus(skuRes.data);
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [filters]);

  const handlePdfExport = () => {
    exportDivToPdf('dashboard-container', 'S-N-Sales-Dashboard-Overview.pdf');
  };

  const handleCsvExport = () => {
    if (!kpis) return;
    const data = [{
      TotalSales: kpis.totalSales,
      YoYGrowth: kpis.revenueGrowthPercent,
      Transactions: kpis.totalTransactions,
      GrossMargin: kpis.grossMargin,
      MarginPct: kpis.grossMarginPercent,
      AOV: kpis.averageOrderValue
    }];
    exportDataToCsv(data, ['Total Sales ($)', 'YoY Growth (%)', 'Transactions', 'Gross Margin ($)', 'Margin (%)', 'Average Order Value ($)'], 'KPI-Metrics.csv');
  };

  // Recharts colors
  const COLORS = ['#0e8ce4', '#38a7f8', '#7cc8fb', '#bae2fd', '#e0effe'];

  if (loading) {
    return (
      <div className="flex h-[60vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm font-semibold text-slate-400">Loading Dashboard Metrics...</p>
        </div>
      </div>
    );
  }

  return (
    <div id="dashboard-container" className="space-y-8 p-1">
      {/* Top Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white transition-colors duration-250">
            Performance Snapshot
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
            Real-time sales performance indicators, geographic spread, and high-velocity SKUs.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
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

      {/* KPI Cards Grid */}
      {kpis && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <KPICard
            title="Total Revenue"
            value={`$${kpis.totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            change={kpis.revenueGrowthPercent}
            icon={DollarSign}
          />
          <KPICard
            title="Gross Margin"
            value={`$${kpis.grossMargin.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            change={kpis.grossMarginPercent}
            isPercentageChange={false}
            subtext="Margin Efficiency"
            icon={Coins}
          />
          <KPICard
            title="Sales Volume"
            value={kpis.totalTransactions.toLocaleString()}
            change={5.2} // placeholder growth comparison
            icon={ShoppingCart}
          />
          <KPICard
            title="Avg Ticket Value"
            value={`$${kpis.averageOrderValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            change={2.8} // placeholder growth comparison
            icon={Percent}
          />
        </div>
      )}

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sales Trend Chart (2/3 width) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <TrendingUp size={16} className="text-brand-500" />
              <span>Revenue &amp; Margin Time series</span>
            </h4>
          </div>
          
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0e8ce4" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#0e8ce4" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorMargin" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800"/>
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
                <Tooltip />
                <Area type="monotone" dataKey="sales" name="Sales" stroke="#0e8ce4" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                <Area type="monotone" dataKey="margin" name="Margin" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorMargin)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Regional Breakdown Donut (1/3 width) */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6">
              <MapPin size={16} className="text-brand-500" />
              <span>Sales by Region</span>
            </h4>
            
            <div className="h-[210px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={geoData?.byRegion || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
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
            {(geoData?.byRegion || []).slice(0, 4).map((r: any, idx: number) => (
              <div key={r.region} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                  <span className="font-bold text-gray-700 dark:text-slate-300">{r.region}</span>
                </div>
                <div className="text-right font-semibold">
                  <span className="text-gray-900 dark:text-white">${r.sales.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                  <span className="text-gray-400 dark:text-slate-500 ml-1.5">({r.sharePercent.toFixed(1)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row - Top products and geographical table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Top Products Table (2/3 width) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Package size={16} className="text-brand-500" />
              <span>Velocity SKU Leaderboard</span>
            </h4>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 text-gray-400 dark:text-slate-500 font-bold uppercase">
                  <th className="pb-3 font-bold">SKU</th>
                  <th className="pb-3 font-bold">Description</th>
                  <th className="pb-3 font-bold">Franchise</th>
                  <th className="pb-3 font-bold text-right">Units Sold</th>
                  <th className="pb-3 font-bold text-right">Revenue ($)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-850">
                {topSkus.map(sku => (
                  <tr key={sku.sku} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 font-extrabold text-brand-500 dark:text-brand-400">{sku.sku}</td>
                    <td className="py-3.5 font-semibold text-gray-700 dark:text-slate-350 max-w-[200px] truncate" title={sku.description}>
                      {sku.description}
                    </td>
                    <td className="py-3.5 text-gray-500 dark:text-slate-400 font-semibold">{sku.franchise}</td>
                    <td className="py-3.5 text-right font-bold text-gray-850 dark:text-slate-200">{sku.unitsSold.toLocaleString()}</td>
                    <td className="py-3.5 text-right font-extrabold text-gray-900 dark:text-white">
                      ${sku.salesAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Geographic list (1/3 width) */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm">
          <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-5">
            <MapPin size={16} className="text-brand-500" />
            <span>Country Contributions</span>
          </h4>

          <div className="space-y-4 max-h-[260px] overflow-y-auto pr-1">
            {(geoData?.byCountry || []).slice(0, 5).map((c: any) => (
              <div key={c.country} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-700 dark:text-slate-350">{c.country}</span>
                  <span className="font-extrabold text-gray-900 dark:text-white">${c.sales.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </div>
                {/* Visual contribution bar */}
                <div className="h-1.5 w-full bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-brand-500 rounded-full" 
                    style={{ 
                      width: `${kpis ? (c.sales / kpis.totalSales) * 100 : 0}%` 
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
