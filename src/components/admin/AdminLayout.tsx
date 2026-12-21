import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  Palette,
  LayoutTemplate,
  FolderTree,
  Package,
  Images,
  Boxes,
  ClipboardList,
  Users,
  MessageSquare,
  Tag,
  Truck,
  BarChart3,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { useShopStore } from '../../store/shopStore';
import { LanguageSwitcher } from '../common/LanguageSwitcher';

const ADMIN_NAV = [
  { to: '/admin/dashboard', key: 'dashboard', icon: LayoutDashboard },
  { to: '/admin/settings', key: 'settings', icon: Store },
  { to: '/admin/branding', key: 'branding', icon: Palette },
  { to: '/admin/homepage', key: 'homepage', icon: LayoutTemplate },
  { to: '/admin/categories', key: 'categories', icon: FolderTree },
  { to: '/admin/products', key: 'products', icon: Package },
  { to: '/admin/images', key: 'images', icon: Images },
  { to: '/admin/inventory', key: 'inventory', icon: Boxes },
  { to: '/admin/orders', key: 'orders', icon: ClipboardList },
  { to: '/admin/customers', key: 'customers', icon: Users },
  { to: '/admin/messages', key: 'messages', icon: MessageSquare },
  { to: '/admin/offers', key: 'offers', icon: Tag },
  { to: '/admin/delivery', key: 'delivery', icon: Truck },
  { to: '/admin/reports', key: 'reports', icon: BarChart3 },
  { to: '/admin/security', key: 'security', icon: ShieldCheck },
];

export const AdminLayout: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => {
  const { t } = useTranslation(['admin', 'common']);
  const navigate = useNavigate();
  const { signOut, profile } = useAuthStore();
  const { settings } = useShopStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerWidth < 1024 : false
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const handleLogout = async () => {
    await signOut();
    toast.success(t('common:notifications.signedOut'));
    navigate('/admin/login');
  };

  const renderNavItems = (collapsed = false) => (
    <nav className="space-y-1" aria-label="Admin navigation">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const label = t(`admin:layout.nav.${item.key}`);
        return (
          <NavLink
            key={item.to}
            to={item.to}
            title={collapsed ? label : undefined}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center ${
                collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
              } rounded-xl py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#F1E8D5] text-[#234B36] font-semibold shadow-xs'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        );
      })}
      <button
        type="button"
        title={collapsed ? t('common:actions.logout') : undefined}
        onClick={handleLogout}
        className={`w-full flex items-center ${
          collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
        } rounded-xl py-2.5 text-sm font-medium text-red-200 hover:bg-red-500/20 hover:text-white transition mt-3`}
      >
        <LogOut className="h-4 w-4 shrink-0" />
        {!collapsed && <span>{t('common:actions.logout')}</span>}
      </button>
    </nav>
  );

  return (
    <div className="h-[100dvh] w-full flex overflow-hidden bg-[#F1E8D5]/30 box-border">
      {/* Tablet & Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex flex-col h-full min-h-0 shrink-0 bg-[#234B36] text-white transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div
          className={`shrink-0 border-b border-white/15 flex items-center ${
            sidebarCollapsed ? 'justify-center p-3' : 'justify-between p-4'
          } gap-2`}
        >
          {!sidebarCollapsed && (
            <Link to="/admin/dashboard" className="min-w-0 flex-1">
              <span className="font-display text-base font-bold text-[#F1E8D5] block truncate">
                {settings.shop_name}
              </span>
              <span className="text-[11px] text-white/70 block truncate">
                {t('admin:layout.controlCenter')}
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white shrink-0"
            aria-label={
              sidebarCollapsed ? t('admin:layout.expandSidebar') : t('admin:layout.collapseSidebar')
            }
            title={
              sidebarCollapsed ? t('admin:layout.expandSidebar') : t('admin:layout.collapseSidebar')
            }
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2.5">
          {renderNavItems(sidebarCollapsed)}
        </div>

        {!sidebarCollapsed && (
          <div className="shrink-0 p-3.5 border-t border-white/15 text-xs text-white/75">
            <p className="font-medium text-white truncate">
              {profile?.full_name || t('admin:layout.storeAdmin')}
            </p>
            <p className="truncate opacity-80">{profile?.email}</p>
          </div>
        )}
      </aside>

      {/* Mobile Navigation Drawer (< 768px) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex" role="dialog" aria-modal="true">
          <div className="w-64 max-w-[82vw] bg-[#234B36] text-white flex flex-col h-full min-h-0 shadow-2xl">
            <div className="shrink-0 p-4 border-b border-white/15 flex items-center justify-between gap-2">
              <span className="font-display font-bold text-[#F1E8D5] truncate">
                {settings.shop_name}
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 hover:bg-white/10 shrink-0"
                aria-label={t('admin:layout.closeMenu')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2.5">
              {renderNavItems(false)}
            </div>
            <div className="shrink-0 p-3.5 border-t border-white/15 text-xs text-white/75">
              <p className="font-medium text-white truncate">
                {profile?.full_name || t('admin:layout.storeAdmin')}
              </p>
              <p className="truncate opacity-80">{profile?.email}</p>
            </div>
          </div>
          <div
            className="flex-1 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 min-h-0 h-full flex flex-col overflow-hidden">
        <header className="shrink-0 z-30 bg-white border-b border-[#234B36]/10 px-3 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              className="md:hidden rounded-xl p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#234B36] hover:bg-[#F1E8D5] shrink-0"
              aria-label={t('admin:layout.openMenu')}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl font-bold text-[#234B36] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden sm:block text-xs text-[#26352B]/65 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher variant="admin" />
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#234B36]/20 bg-[#F1E8D5]/60 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#234B36] hover:bg-[#DCE8D9] transition shrink-0"
            >
              <span className="hidden min-[400px]:inline">{t('admin:layout.viewStore')}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:p-6">
          <div className="mx-auto w-full max-w-7xl min-w-0 box-border pb-6">{children}</div>
        </main>
      </div>
    </div>
  );
};
