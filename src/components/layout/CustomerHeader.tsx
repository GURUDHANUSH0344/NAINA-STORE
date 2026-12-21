import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  ShoppingBag,
  ShoppingBasket,
  X,
  Phone,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useShopStore } from '../../store/shopStore';
import { useCartStore } from '../../store/cartStore';
import { LanguageSwitcher } from '../common/LanguageSwitcher';

export const CustomerHeader: React.FC = () => {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const { settings } = useShopStore();
  const items = useCartStore((s) => s.items);

  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) {
      navigate('/products');
    } else {
      navigate(`/search?q=${encodeURIComponent(q)}`);
    }
    setMobileMenuOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'text-[var(--color-primary)] font-semibold' : 'text-[#26352B]/80 hover:text-[var(--color-primary)]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#234B36]/10 bg-white/95 backdrop-blur-md">
      {/* Top utility strip */}
      <div className="bg-[var(--color-primary)] text-white text-[11px] sm:text-xs py-1.5 px-3 sm:px-4">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="truncate max-w-[200px] sm:max-w-none">{settings.tagline}</span>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href={`tel:${settings.phone}`}
              className="inline-flex items-center gap-1 hover:underline"
            >
              <Phone className="h-3 w-3 shrink-0" />
              <span>{settings.phone}</span>
            </a>
            <span className="hidden sm:inline opacity-80">
              {settings.opening_time} – {settings.closing_time}
            </span>
          </div>
        </div>
      </div>

      {/* Main header bar */}
      <div className="mx-auto max-w-7xl px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden rounded-xl p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#26352B] hover:bg-[#F1E8D5]"
            aria-label={t('nav.toggleMenu')}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            {settings.logo_url ? (
              <img
                src={settings.logo_url}
                alt={settings.shop_name}
                width={40}
                height={40}
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl object-contain bg-[#F1E8D5]/50 p-1 shrink-0"
              />
            ) : (
              <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-[var(--color-primary)] text-white flex items-center justify-center shrink-0 shadow-xs">
                <ShoppingBasket className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
            )}
            <div className="min-w-0">
              <span className="font-display text-base sm:text-xl font-bold tracking-tight text-[var(--color-primary)] block truncate">
                {settings.shop_name}
              </span>
              <span className="hidden sm:block text-[11px] text-[#A47752] font-medium truncate">
                {settings.tagline}
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-5" aria-label="Main navigation">
          <NavLink to="/" className={navLinkClass} end>
            {t('nav.home')}
          </NavLink>
          <NavLink to="/categories" className={navLinkClass}>
            {t('nav.categories')}
          </NavLink>
          <NavLink to="/products" className={navLinkClass}>
            {t('nav.allProducts')}
          </NavLink>
          <NavLink to="/my-orders" className={navLinkClass}>
            {t('nav.myOrders')}
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            {t('nav.contactUs')}
          </NavLink>
        </nav>

        {/* Search + Language Switcher + Cart */}
        <div className="flex items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              aria-label={t('nav.searchPlaceholder')}
              className="w-40 xl:w-56 rounded-xl border border-[#234B36]/20 bg-[#F1E8D5]/40 pl-3 pr-8 py-2 text-xs sm:text-sm text-[#26352B] placeholder:text-[#26352B]/50 focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label={t('nav.searchLabel')}
              className="absolute right-2.5 text-[#234B36]/70 hover:text-[#234B36]"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <LanguageSwitcher variant="header" className="hidden sm:inline-flex" />

          <Link
            to="/cart"
            className="relative inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-[var(--color-primary)] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:opacity-95 transition shadow-xs shrink-0"
            aria-label={t('nav.shoppingCart')}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">{t('nav.cart')}</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F1E8D5] px-1.5 text-xs font-bold text-[#234B36]">
              {items.length > 0 ? items.length : totalCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Mobile Search, Language Switcher & Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#234B36]/10 bg-white px-4 py-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('nav.mobileSearchPlaceholder')}
              className="w-full rounded-xl border border-[#234B36]/20 bg-[#F1E8D5]/40 pl-3.5 pr-10 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
            />
            <button type="submit" aria-label={t('nav.searchLabel')} className="absolute right-3 text-[#234B36]">
              <Search className="h-4 w-4" />
            </button>
          </form>

          <LanguageSwitcher variant="drawer" />

          <nav className="grid grid-cols-2 gap-2">
            {[
              { to: '/', label: t('nav.home') },
              { to: '/categories', label: t('nav.categories') },
              { to: '/products', label: t('nav.allProducts') },
              { to: '/my-orders', label: t('nav.myOrders') },
              { to: '/contact', label: t('nav.contactUs') },
              { to: '/cart', label: t('nav.shoppingCart') },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl bg-[#F1E8D5]/50 px-3.5 py-2.5 text-sm font-medium text-[#26352B] hover:bg-[#DCE8D9]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};
