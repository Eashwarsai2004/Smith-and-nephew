import axios from 'axios';
import { Filters } from '../context/FilterContext';

// Helper to convert filter objects into URL query parameter strings
function buildQueryString(filters: Filters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, String(value));
    }
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  getKPIs: async (filters: Filters) => {
    const res = await axios.get(`/api/analytics/kpis${buildQueryString(filters)}`);
    return res.data;
  },

  getSalesTrend: async (filters: Filters, groupby: 'month' | 'quarter' | 'year' = 'month') => {
    const qs = buildQueryString(filters);
    const connector = qs ? '&' : '?';
    const res = await axios.get(`/api/analytics/sales-trend${qs}${connector}groupby=${groupby}`);
    return res.data;
  },

  getProductSummary: async (filters: Filters) => {
    const res = await axios.get(`/api/analytics/products/summary${buildQueryString(filters)}`);
    return res.data;
  },

  getGeographySummary: async (filters: Filters) => {
    const res = await axios.get(`/api/analytics/geography${buildQueryString(filters)}`);
    return res.data;
  },

  getSKUs: async (
    filters: Filters,
    page: number = 1,
    limit: number = 10,
    search: string = '',
    sortBy: string = 'salesAmount',
    sortOrder: 'asc' | 'desc' = 'desc'
  ) => {
    const qs = buildQueryString(filters);
    const connector = qs ? '&' : '?';
    const pagingQs = `page=${page}&limit=${limit}&search=${encodeURIComponent(search)}&sortBy=${sortBy}&sortOrder=${sortOrder}`;
    
    const res = await axios.get(`/api/analytics/products/skus${qs}${connector}${pagingQs}`);
    return res.data;
  },

  uploadFile: async (file: File, fileType: 'calendar' | 'entity' | 'product') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileType', fileType);

    const res = await axios.post('/api/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  getJobStatus: async (jobId: string) => {
    const res = await axios.get(`/api/upload/status/${jobId}`);
    return res.data;
  },
};

export default api;
