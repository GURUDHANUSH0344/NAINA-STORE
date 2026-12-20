import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, MessageCircle, Phone, Mail, Clock, ShoppingBasket, Lock } from 'lucide-react';
import { useShopStore } from '../../store/shopStore';
import { buildWhatsAppUrl } from '../../utils/format';

export const CustomerFooter: React.FC = () => {
  const { settings } = useShopStore();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Hello ${settings.shop_name}! I have a question about grocery delivery.`
  );

  return (
    <footer className="mt-16 bg-[var(--color-primary)] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
        {/* Brand */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            {settings.logo_url ? (
              <img
                src={settings.logo_url}
                alt={settings.shop_name}
                className="h-10 w-10 rounded-xl object-contain bg-white p-1"
              />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center">
                <ShoppingBasket className="h-5 w-5 text-[#F1E8D5]" />
              </div>
            )}
            <div>
              <h3 className="font-display text-lg font-bold">{settings.shop_name}</h3>
              <p className="text-xs text-[#F1E8D5]">{settings.tagline}</p>
            </div>
          </div>
          <p className="text-sm text-white/80 leading-relaxed">{settings.description}</p>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="font-display text-base font-semibold text-[#F1E8D5] mb-3">
            Quick Links
          </h4>
          <ul className="space-y-2 text-sm text-white/85">
            <li>
              <Link to="/" className="hover:text-[#F1E8D5]">
                Home
              </Link>
            </li>
            <li>
              <Link to="/categories" className="hover:text-[#F1E8D5]">
                Browse Categories
              </Link>
            </li>
            <li>
              <Link to="/products" className="hover:text-[#F1E8D5]">
                All Products
              </Link>
            </li>
            <li>
              <Link to="/my-orders" className="hover:text-[#F1E8D5]">
                My Orders & Tracking
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-[#F1E8D5]">
                Contact & Support
              </Link>
            </li>
          </ul>
        </div>

        {/* Policies & Ordering */}
        <div>
          <h4 className="font-display text-base font-semibold text-[#F1E8D5] mb-3">
            Ordering & Policies
          </h4>
          <ul className="space-y-2 text-sm text-white/85">
            <li>
              <Link to="/cart" className="hover:text-[#F1E8D5]">
                Shopping Cart & WhatsApp Order
              </Link>
            </li>
            <li>
              <Link to="/checkout" className="hover:text-[#F1E8D5]">
                Cash on Delivery Checkout
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="hover:text-[#F1E8D5]">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-[#F1E8D5]">
                Terms & Conditions
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact Info */}
        <div className="space-y-2.5 text-sm text-white/85">
          <h4 className="font-display text-base font-semibold text-[#F1E8D5] mb-3">
            Visit or Call Us
          </h4>
          <p className="flex items-start gap-2">
            <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[#F1E8D5]" />
            <span>
              {settings.address}, {settings.city}, {settings.state} {settings.postal_code}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-4 w-4 shrink-0 text-[#F1E8D5]" />
            <a href={`tel:${settings.phone}`} className="hover:underline">
              {settings.phone}
            </a>
          </p>
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 shrink-0 text-[#F1E8D5]" />
            <a href={`mailto:${settings.email}`} className="hover:underline">
              {settings.email}
            </a>
          </p>
          <p className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-[#F1E8D5]" />
            <span>
              {settings.working_days} ({settings.opening_time} – {settings.closing_time})
            </span>
          </p>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#F1E8D5] px-4 py-2 text-xs font-semibold text-[#234B36] hover:bg-white transition"
          >
            <MessageCircle className="h-4 w-4" />
            Chat on WhatsApp
          </a>
        </div>
      </div>

      <div className="border-t border-white/15 py-4 px-4">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75">
          <p className="text-center sm:text-left">{settings.footer_text}</p>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F1E8D5]/35 bg-[#F1E8D5]/10 px-3.5 py-1.5 text-xs font-semibold text-[#F1E8D5] hover:bg-[#F1E8D5] hover:text-[#234B36] transition shrink-0"
          >
            <Lock className="h-3.5 w-3.5" />
            Admin Access
          </Link>
        </div>
      </div>
    </footer>
  );
};
