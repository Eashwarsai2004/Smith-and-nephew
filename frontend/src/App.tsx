import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { FilterProvider } from './context/FilterContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProductAnalytics from './pages/ProductAnalytics';
import GeographyAnalytics from './pages/GeographyAnalytics';
import TimeAnalytics from './pages/TimeAnalytics';
import Upload from './pages/Upload';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <FilterProvider>
            <Routes>
              {/* Public login route */}
              <Route path="/login" element={<Login />} />

              {/* Protected dashboard routes */}
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="products" element={<ProductAnalytics />} />
                <Route path="geography" element={<GeographyAnalytics />} />
                <Route path="time" element={<TimeAnalytics />} />
                <Route path="upload" element={<Upload />} />
              </Route>
            </Routes>
          </FilterProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};
export default App;
