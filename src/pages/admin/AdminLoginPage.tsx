import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, ShoppingBasket, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useShopStore } from '../../store/shopStore';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';

export const AdminLoginPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuthStore();
  const { settings } = useShopStore();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (user && profile?.role === 'admin' && profile.is_active) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!password) {
      setErrorMsg(t('admin:login.enterPassword'));
      return;
    }

    setSubmitting(true);
    try {
      await authService.signInAdminWithPasswordOnly(password);
      await refreshProfile();
      toast.success(t('admin:login.granted'));
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Invalid administrator password.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F1E8D5]/60 flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-5">
        <div className="flex justify-end">
          <LanguageSwitcher variant="admin" />
        </div>
        <SupabaseNotice compact />

        <div className="rounded-3xl bg-white p-7 sm:p-8 shadow-lg border border-[#234B36]/15">
          {/* NAINA STORE Branding + Admin Access Heading */}
          <div className="text-center space-y-2.5 mb-7">
            <div className="flex items-center justify-center gap-2.5">
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={settings.shop_name}
                  className="h-11 w-11 rounded-2xl object-contain bg-[#F1E8D5] p-1"
                />
              ) : (
                <div className="h-11 w-11 rounded-2xl bg-[#234B36] text-[#F1E8D5] flex items-center justify-center shadow-xs">
                  <ShoppingBasket className="h-6 w-6" />
                </div>
              )}
              <span className="font-display text-xl font-bold tracking-tight text-[#234B36]">
                {settings.shop_name}
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold text-[#234B36] pt-1">
              {t('admin:login.heading')}
            </h1>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="admin-password" className="sr-only">
                Admin Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#A47752]" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('admin:login.passwordPlaceholder')}
                  className="w-full rounded-xl border border-[#234B36]/25 bg-[#F1E8D5]/20 pl-10 pr-11 py-2.5 text-sm text-[#26352B] placeholder:text-[#26352B]/50 focus:border-[#234B36] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 p-1 text-[#26352B]/60 hover:text-[#234B36]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#234B36] py-3 text-sm font-semibold text-white hover:bg-[#1a3828] transition disabled:opacity-60 flex items-center justify-center gap-2 shadow-xs"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? t('admin:login.verifying') : t('admin:login.loginButton')}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#234B36]/10 text-center">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#234B36]/20 bg-[#F1E8D5]/50 px-4 py-2 text-xs font-semibold text-[#234B36] hover:bg-[#DCE8D9] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('common:actions.backToStore')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
