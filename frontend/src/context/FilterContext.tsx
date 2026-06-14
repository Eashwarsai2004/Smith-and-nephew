import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

export interface Filters {
  startDate?: string;
  endDate?: string;
  region?: string;
  country?: string;
  cluster?: string;
  franchise?: string;
  brandFamily?: string;
}

interface FilterContextType {
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
  metadata: {
    regions: string[];
    countries: string[];
    franchises: string[];
    brandFamilies: string[];
    dateRange: { minDate: string; maxDate: string };
  };
  isLoadingMetadata: boolean;
  resetFilters: () => void;
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export const FilterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  
  const [filters, setFilters] = useState<Filters>({
    startDate: '',
    endDate: '',
    region: '',
    country: '',
    franchise: '',
    brandFamily: ''
  });

  const [metadata, setMetadata] = useState({
    regions: [] as string[],
    countries: [] as string[],
    franchises: [] as string[],
    brandFamilies: [] as string[],
    dateRange: { minDate: '2024-01-01', maxDate: '2024-12-31' }
  });

  const [isLoadingMetadata, setIsLoadingMetadata] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      setIsLoadingMetadata(true);
      axios.get('/api/analytics/filters')
        .then(res => {
          setMetadata(res.data);
          // Set initial date range filters
          setFilters(prev => ({
            ...prev,
            startDate: res.data.dateRange.minDate,
            endDate: res.data.dateRange.maxDate
          }));
          setIsLoadingMetadata(false);
        })
        .catch(err => {
          console.error('Failed to load filter metadata:', err);
          setIsLoadingMetadata(false);
        });
    }
  }, [isAuthenticated]);

  const resetFilters = () => {
    setFilters({
      startDate: metadata.dateRange.minDate,
      endDate: metadata.dateRange.maxDate,
      region: '',
      country: '',
      franchise: '',
      brandFamily: ''
    });
  };

  return (
    <FilterContext.Provider
      value={{
        filters,
        setFilters,
        metadata,
        isLoadingMetadata,
        resetFilters
      }}
    >
      {children}
    </FilterContext.Provider>
  );
};

export const useFilters = () => {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error('useFilters must be used within a FilterProvider');
  }
  return context;
};
export default FilterContext;
