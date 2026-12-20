import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const ProtectedAdminRoute: React.FC = () => {
  const { user, profile, loading, initialized } = useAuthStore();
  const location = useLocation();

  if (!initialized || loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F1E8D5]/40 text-[#234B36]">
        <Loader2 className="h-8 w-8 animate-spin mb-3" />
        <p className="text-sm font-medium">Verifying administrator session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (!profile || profile.role !== 'admin' || !profile.is_active) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F1E8D5]/40 p-4">
        <div className="max-w-md w-full rounded-2xl bg-white p-6 text-center shadow-lg border border-red-200">
          <ShieldAlert className="h-12 w-12 text-red-600 mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-[#26352B]">Access Denied</h2>
          <p className="mt-2 text-sm text-[#26352B]/75">
            This account does not have administrator privileges. Customers cannot access the store
            admin panel.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <a
              href="/"
              className="rounded-xl bg-[#234B36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a3828]"
            >
              Return to Store
            </a>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
};
