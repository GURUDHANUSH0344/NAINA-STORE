import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { customerRouteElements } from './routes/CustomerRoutes';
import { adminRouteElements } from './routes/AdminRoutes';
import { useAuthStore } from './store/authStore';
import { useShopStore } from './store/shopStore';

export const App: React.FC = () => {
  const initializeAuth = useAuthStore((s) => s.initialize);
  const fetchStoreConfig = useShopStore((s) => s.fetchStoreConfig);

  useEffect(() => {
    initializeAuth();
    fetchStoreConfig();
  }, [initializeAuth, fetchStoreConfig]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <Routes>
          {customerRouteElements}
          {adminRouteElements}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
