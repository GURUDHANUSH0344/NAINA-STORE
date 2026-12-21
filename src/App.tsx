import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { customerRouteElements } from './routes/CustomerRoutes';
import { adminRouteElements } from './routes/AdminRoutes';
import { useAuthStore } from './store/authStore';
import { useShopStore } from './store/shopStore';

const PageLoader: React.FC = () => {
  const { t } = useTranslation('common');
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2 text-[#234B36]">
      <Loader2 className="h-7 w-7 animate-spin" />
      <span className="text-xs font-medium">{t('actions.loading')}</span>
    </div>
  );
};

export const App: React.FC = () => {
  const initializeAuth = useAuthStore((s) => s.initialize);
  const fetchStoreConfig = useShopStore((s) => s.fetchStoreConfig);

  useEffect(() => {
    initializeAuth();
    fetchStoreConfig();

    const handleFocus = () => {
      fetchStoreConfig();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [initializeAuth, fetchStoreConfig]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {customerRouteElements}
            {adminRouteElements}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
