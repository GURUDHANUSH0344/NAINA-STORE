import React, { useState } from 'react';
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
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '../../store/authStore';
import { useShopStore } from '../../store/shopStore';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/settings', label: 'Shop Settings', icon: Store },
  { to: '/admin/branding', label: 'Branding & Logo', icon: Palette },
  { to: '/admin/homepage', label: 'Homepage Management', icon: LayoutTemplate },
  { to: '/admin/categories', label: 'Category Management', icon: FolderTree },
  { to: '/admin/products', label: 'Product Management', icon: Package },
  { to: '/admin/images', label: 'Image Management', icon: Images },
  { to: '/admin/inventory', label: 'Inventory Management', icon: Boxes },
  { to: '/admin/orders', label: 'Order Management', icon: ClipboardList },
  { to: '/admin/customers', label: 'Customer Management', icon: Users },
  { to: '/admin/messages', label: 'Messages', icon: MessageSquare },
  { to: '/admin/offers', label: 'Offers & Discounts', icon: Tag },
  { to: '/admin/delivery', label: 'Delivery Settings', icon: Truck },
  { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/admin/security', label: 'Admin Account & Security', icon: ShieldCheck },
];

export const AdminLayout: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => {
  const navigate = useNavigate();
  const { signOut, profile } = useAuthStore();
  const { settings } = useShopStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    toast.success('Signed out of Admin Dashboard');
    navigate('/admin/login');
  };

  const renderNavItems = () => (
    <nav className="space-y-1">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#F1E8D5] text-[#234B36] font-semibold shadow-xs'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
      <button
        type="button"
        onClick={handleLogout}
        className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-200 hover:bg-red-500/20 hover:text-white transition mt-3"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        <span>Logout</span>
      </button>
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F1E8D5]/30">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col bg-[#234B36] text-white shrink-0">
        <div className="p-5 border-b border-white/15">
          <Link to="/admin/dashboard" className="block">
            <span className="font-display text-lg font-bold text-[#F1E8D5] block truncate">
              {settings.shop_name}
            </span>
            <span className="text-xs text-white/70">Admin Control Center</span>
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto p-3">{renderNavItems()}</div>
        <div className="p-4 border-t border-white/15 text-xs text-white/75">
          <p className="font-medium text-white truncate">{profile?.full_name || 'Store Admin'}</p>
          <p className="truncate opacity-80">{profile?.email}</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-[#234B36] text-white flex flex-col h-full shadow-2xl">
            <div className="p-4 border-b border-white/15 flex items-center justify-between">
              <span className="font-display font-bold text-[#F1E8D5] truncate">
                {settings.shop_name} Admin
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">{renderNavItems()}</div>
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-[#234B36]/10 px-3 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              className="lg:hidden rounded-xl p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#234B36] hover:bg-[#F1E8D5]"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl font-bold text-[#234B36] truncate">
                {title}
              </h1>
              {subtitle && <p className="hidden sm:block text-xs text-[#26352B]/65 truncate">{subtitle}</p>}
            </div>
          </div>

          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#234B36]/20 bg-[#F1E8D5]/60 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#234B36] hover:bg-[#DCE8D9] transition shrink-0"
          >
            <span className="hidden min-[380px]:inline">View Storefront</span>
            <span className="min-[380px]:hidden">Store</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
