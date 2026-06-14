import React, { useState } from 'react';
import api from '../services/api';
import { UploadCloud, AlertCircle, CheckCircle, RefreshCw, HelpCircle } from 'lucide-react';

export const Upload: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<'calendar' | 'entity' | 'product'>('calendar');
  const [_, setJobId] = useState<string | null>(null);
  
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'completed' | 'failed'>('idle');
  const [percent, setPercent] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const pollJobStatus = (id: string) => {
    const interval = setInterval(async () => {
      try {
        const job = await api.getJobStatus(id);
        
        if (job.status === 'completed') {
          setStatus('completed');
          setPercent(100);
          clearInterval(interval);
        } else if (job.status === 'failed') {
          setStatus('failed');
          setError(job.error || 'Database ingestion failed.');
          clearInterval(interval);
        } else {
          // processing
          setStatus('processing');
          setPercent(job.percentComplete || 40);
        }
      } catch (err: any) {
        setStatus('failed');
        setError('Failed to query upload status.');
        clearInterval(interval);
      }
    }, 2000);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file first.');
      return;
    }

    setError(null);
    setStatus('uploading');
    setPercent(20);

    try {
      const res = await api.uploadFile(file, fileType);
      setJobId(res.jobId);
      setStatus('processing');
      setPercent(40);
      pollJobStatus(res.jobId);
    } catch (err: any) {
      setStatus('failed');
      setError(err.response?.data?.error || 'Failed to upload file to backend server.');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto p-1">
      {/* Header */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 dark:text-white transition-colors duration-250">
          Excel Data Ingestion Center
        </h3>
        <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
          Replace or update database dimension matrices (Calendar keys, Entity maps, or SKU Hierarchies).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Upload Form (2/3 width) */}
        <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm space-y-6">
          <form onSubmit={handleUploadSubmit} className="space-y-6">
            {/* File Type Selection */}
            <div>
              <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-2.5">
                Target Database Dimension Table
              </label>
              <div className="grid grid-cols-3 gap-3">
                {([
                  { type: 'calendar', label: 'Calendar Tbl' },
                  { type: 'entity', label: 'Entity Mapping' },
                  { type: 'product', label: 'Product Hierarchy' }
                ] as const).map(opt => (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => setFileType(opt.type)}
                    className={`py-3 rounded-xl border text-xs font-bold transition-all duration-150 cursor-pointer text-center ${
                      fileType === opt.type
                        ? 'bg-brand-500 border-brand-500 text-white shadow-md shadow-brand-500/25'
                        : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-650 dark:text-slate-350 hover:bg-gray-55 dark:hover:bg-slate-850'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Drag and drop zone */}
            <div>
              <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-2.5">
                Upload File (.xlsx or .xlsb)
              </label>
              <div className="relative border-2 border-dashed border-gray-200 dark:border-slate-800 rounded-2xl p-8 hover:border-brand-500 transition-colors flex flex-col items-center justify-center text-center cursor-pointer">
                <input
                  type="file"
                  accept=".xlsx,.xlsb"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                
                <UploadCloud size={40} className="text-brand-500 mb-3" />
                {file ? (
                  <div>
                    <p className="text-xs font-bold text-gray-800 dark:text-white">{file.name}</p>
                    <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-bold text-gray-700 dark:text-slate-300">
                      Drag and drop your Excel file here, or click to browse
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1.5 uppercase font-semibold">
                      Supports standard excel sheets up to 20MB
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Ingestion progress bars */}
            {status !== 'idle' && (
              <div className="bg-gray-50 dark:bg-slate-950/40 p-4 border border-gray-200/50 dark:border-slate-850 rounded-xl space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold">
                    {status === 'uploading' && <RefreshCw size={14} className="animate-spin text-brand-500" />}
                    {status === 'processing' && <RefreshCw size={14} className="animate-spin text-brand-500" />}
                    {status === 'completed' && <CheckCircle size={14} className="text-emerald-500" />}
                    {status === 'failed' && <AlertCircle size={14} className="text-rose-500" />}
                    <span className="capitalize text-gray-800 dark:text-white">
                      {status === 'processing' ? 'Ingestion In Progress' : `${status}...`}
                    </span>
                  </div>
                  <span className="font-extrabold text-brand-500">{percent}%</span>
                </div>

                <div className="h-2 w-full bg-gray-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${
                      status === 'failed' ? 'bg-rose-500' : status === 'completed' ? 'bg-emerald-500' : 'bg-brand-500'
                    }`}
                    style={{ width: `${percent}%` }}
                  ></div>
                </div>

                {status === 'processing' && (
                  <p className="text-[10px] text-gray-400 dark:text-slate-500 font-semibold uppercase">
                    Running Python Pandas transformation layer. Processing 514k records can take up to 40 seconds...
                  </p>
                )}
              </div>
            )}

            {/* Error alerts */}
            {error && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-rose-500 text-xs">
                <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={!file || status === 'uploading' || status === 'processing'}
              className="w-full py-3 bg-brand-500 hover:bg-brand-600 disabled:bg-gray-150 disabled:text-gray-400 dark:disabled:bg-slate-800 text-white font-bold rounded-xl transition-all shadow-md text-xs cursor-pointer disabled:cursor-not-allowed"
            >
              Start Ingestion
            </button>
          </form>
        </div>

        {/* Documentation Sidebar (1/3 width) */}
        <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl text-slate-300 text-xs space-y-6 h-fit">
          <h4 className="font-bold text-white flex items-center gap-2 text-sm">
            <HelpCircle size={16} className="text-brand-400" />
            <span>Ingestion Specifications</span>
          </h4>

          <div className="space-y-4 leading-relaxed">
            <div className="space-y-1">
              <h5 className="font-bold text-white uppercase text-[10px] tracking-wider text-brand-400">
                1. Calendar Table Schema
              </h5>
              <p className="text-slate-400">
                Requires column labels: <code className="text-slate-300">CLNDR_DT_KEY</code>, <code className="text-slate-300">CLNDR_DT</code>, <code className="text-slate-300">YR_NUM</code>, <code className="text-slate-300">MTH_NUM</code>, and <code className="text-slate-300">IS_WKDAY</code>.
              </p>
            </div>

            <div className="space-y-1">
              <h5 className="font-bold text-white uppercase text-[10px] tracking-wider text-brand-400">
                2. Entity Mapping Schema
              </h5>
              <p className="text-slate-400">
                Requires column labels: <code className="text-slate-300">Entity Code</code>, <code className="text-slate-300">Entity Name</code>, <code className="text-slate-300">Country</code>, <code className="text-slate-300">2024 Region</code>, and <code className="text-slate-300">2024 Cluster</code>.
              </p>
            </div>

            <div className="space-y-1">
              <h5 className="font-bold text-white uppercase text-[10px] tracking-wider text-brand-400">
                3. Product Hierarchy Schema
              </h5>
              <p className="text-slate-400">
                Requires columns: <code className="text-slate-300">SKU</code>, <code className="text-slate-300">SKU_DESCRIPTION</code>, <code className="text-slate-300">FRANCHISE</code>, <code className="text-slate-300">BRAND_FAMILY</code>, and <code className="text-slate-300">PRODUCT</code>. Supports large XLSB binary formats.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Upload;
