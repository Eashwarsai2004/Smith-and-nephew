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
  ResponsiveContainer 
} from 'recharts';
import { 
  Search, 
  Download, 
  ChevronLeft, 
  ChevronRight, 
  Package, 
  SlidersHorizontal,
  ArrowUpDown
} from 'lucide-react';

export const ProductAnalytics: React.FC = () => {
  const { filters } = useFilters();
  
  // States for summary metrics
  const [productSummary, setProductSummary] = useState<any>(null);
  
  // States for SKU performance list
  const [skuData, setSkuData] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('salesAmount');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [loadingSKUs, setLoadingSKUs] = useState(true);

  // Load summary metrics (franchises and brand families)
  useEffect(() => {
    async function loadSummary() {
      setLoadingMetrics(true);
      try {
        const res = await api.getProductSummary(filters);
        setProductSummary(res);
      } catch (err) {
        console.error('Failed to load product summaries:', err);
      } finally {
        setLoadingMetrics(false);
      }
    }
    loadSummary();
  }, [filters]);

  // Load SKU performance (with pagination, search, sorting)
  useEffect(() => {
    async function loadSKUs() {
      setLoadingSKUs(true);
      try {
        const res = await api.getSKUs(filters, page, limit, search, sortBy, sortOrder);
        setSkuData(res.data);
        setTotalPages(res.pagination.totalPages);
        setTotalCount(res.pagination.totalCount);
      } catch (err) {
        console.error('Failed to load SKUs:', err);
      } finally {
        setLoadingSKUs(false);
      }
    }
    loadSKUs();
  }, [filters, page, limit, search, sortBy, sortOrder]);

  // Reset page index if filters change
  useEffect(() => {
    setPage(1);
  }, [filters, search]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const handleExportSkus = () => {
    if (skuData.length === 0) return;
    
    // Create format mapping for download
    const exportRows = skuData.map(s => ({
      SKU: s.sku,
      Description: s.description,
      Franchise: s.franchise,
      BrandFamily: s.brandFamily,
      UnitsSold: s.unitsSold,
      Revenue: s.salesAmount,
      Margin: s.marginAmount
    }));

    exportDataToCsv(
      exportRows, 
      ['SKU Code', 'Description', 'Franchise', 'Brand Family', 'Units Sold', 'Revenue ($)', 'Margin ($)'], 
      'SKU-Performance-Report.csv'
    );
  };

  const handlePdfExport = () => {
    exportDivToPdf('product-analytics-container', 'S-N-Product-Portfolio-Report.pdf');
  };

  if (loadingMetrics) {
    return (
      <div className="flex h-[60vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm font-semibold text-slate-400">Loading Product Metrics...</p>
        </div>
      </div>
    );
  }

  return (
    <div id="product-analytics-container" className="space-y-8 p-1">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white transition-colors duration-250">
            Portfolio Breakdown
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
            Compare products by division (Franchise) and trace individual SKU velocities.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePdfExport}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-xs font-bold text-white rounded-xl transition-colors shadow-lg shadow-brand-500/25 cursor-pointer"
          >
            <Download size={14} />
            <span>Export Portfolio PDF</span>
          </button>
        </div>
      </div>

      {/* Grid: Franchise Chart (2/3) and Brand Families (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Franchise Performance (Bar Chart) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm">
          <h4 className="text-sm font-bold text-gray-800 dark:text-white mb-6">
            Revenue by Franchise
          </h4>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productSummary?.byFranchise || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
                <XAxis 
                  dataKey="franchise" 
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
                <Bar dataKey="sales" name="Sales" fill="#0e8ce4" radius={[6, 6, 0, 0]} barSize={40} />
                <Bar dataKey="margin" name="Margin" fill="#10b981" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Brand Families Shares */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-bold text-gray-800 dark:text-white mb-5">
              Top Brand Families
            </h4>
            <div className="space-y-4 max-h-[260px] overflow-y-auto pr-1">
              {(productSummary?.byBrandFamily || []).map((b: any) => (
                <div key={b.brandFamily} className="flex items-center justify-between text-xs border-b border-gray-50 dark:border-slate-800/40 pb-2.5 last:border-0 last:pb-0">
                  <div>
                    <span className="font-extrabold text-gray-800 dark:text-white">{b.brandFamily || 'N/A'}</span>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">Brand Family</p>
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-gray-900 dark:text-white">${b.sales.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                    <p className="text-[10px] text-emerald-500 dark:text-emerald-400 font-semibold mt-0.5">
                      ${b.margin.toLocaleString(undefined, { maximumFractionDigits: 0 })} Margin
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Detailed SKU Search Grid */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm">
        {/* Search controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Package size={18} className="text-brand-500" />
            <h4 className="text-sm font-bold text-gray-800 dark:text-white">
              SKU Inventory Performance
            </h4>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500">
                <Search size={14} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or description..."
                className="pl-9 pr-4 py-2 bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-800 rounded-xl outline-none text-xs text-gray-700 dark:text-slate-300 placeholder-gray-400 dark:placeholder-slate-500 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 w-[240px]"
              />
            </div>

            {/* Export CSV button */}
            <button
              onClick={handleExportSkus}
              className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-800 text-xs font-bold text-gray-700 dark:text-slate-350 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* SKUs Table */}
        <div className="overflow-x-auto min-h-[300px]">
          {loadingSKUs ? (
            <div className="flex h-[200px] w-full items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
            </div>
          ) : skuData.length === 0 ? (
            <div className="flex h-[200px] w-full flex-col items-center justify-center text-slate-400 text-xs gap-1.5">
              <SlidersHorizontal size={24} />
              <p className="font-semibold">No products found matching filters or query.</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 text-gray-400 dark:text-slate-500 font-bold uppercase">
                  <th className="pb-3 font-bold">SKU</th>
                  <th className="pb-3 font-bold">Description</th>
                  <th className="pb-3 font-bold">Franchise</th>
                  <th className="pb-3 font-bold">Brand Family</th>
                  
                  <th 
                    onClick={() => handleSort('unitsSold')} 
                    className="pb-3 font-bold text-right cursor-pointer hover:text-brand-500 select-none"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Units Sold</span>
                      <ArrowUpDown size={11} />
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort('salesAmount')} 
                    className="pb-3 font-bold text-right cursor-pointer hover:text-brand-500 select-none"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Revenue</span>
                      <ArrowUpDown size={11} />
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort('marginAmount')} 
                    className="pb-3 font-bold text-right cursor-pointer hover:text-brand-500 select-none"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Margin</span>
                      <ArrowUpDown size={11} />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-850">
                {skuData.map(sku => (
                  <tr key={sku.sku} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 font-extrabold text-brand-500 dark:text-brand-400">{sku.sku}</td>
                    <td className="py-3.5 font-semibold text-gray-700 dark:text-slate-350 max-w-[240px] truncate" title={sku.description}>
                      {sku.description}
                    </td>
                    <td className="py-3.5 text-gray-500 dark:text-slate-400 font-semibold">{sku.franchise}</td>
                    <td className="py-3.5 text-gray-500 dark:text-slate-400 font-semibold">{sku.brandFamily || 'N/A'}</td>
                    <td className="py-3.5 text-right font-bold text-gray-850 dark:text-slate-200">{sku.unitsSold.toLocaleString()}</td>
                    <td className="py-3.5 text-right font-extrabold text-gray-950 dark:text-white">
                      ${sku.salesAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 text-right font-bold text-emerald-500 dark:text-emerald-450">
                      ${sku.marginAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination controls */}
        {skuData.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-100 dark:border-slate-800 pt-5 mt-4 text-xs font-semibold text-gray-500 dark:text-slate-400">
            <div>
              <span>Showing </span>
              <span className="font-bold text-gray-900 dark:text-white">
                {Math.min((page - 1) * limit + 1, totalCount)} - {Math.min(page * limit, totalCount)}
              </span>
              <span> of </span>
              <span className="font-bold text-gray-900 dark:text-white">{totalCount.toLocaleString()}</span>
              <span> SKUs</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="p-2 border border-gray-200 dark:border-slate-800 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              
              <span className="px-3.5">
                Page <span className="font-bold text-gray-900 dark:text-white">{page}</span> of <span className="font-bold text-gray-900 dark:text-white">{totalPages}</span>
              </span>

              <button
                onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                className="p-2 border border-gray-200 dark:border-slate-800 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default ProductAnalytics;
