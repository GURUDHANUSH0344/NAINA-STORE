import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { CategoryCard } from '../../components/categories/CategoryCard';
import { ProductCard } from '../../components/products/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeletons';
import { useShopStore } from '../../store/shopStore';
import { isSupabaseConfigured } from '../../lib/supabase';
import { shopSettingsService } from '../../services/shopSettingsService';
import { categoryService } from '../../services/categoryService';
import { productService } from '../../services/productService';
import { buildWhatsAppUrl, formatINR } from '../../utils/format';
import type { Banner, Category, HomepageSection, Product } from '../../types';

const TAMIL_SECTION_DEFAULTS: Record<string, { title: string; subtitle: string }> = {
  hero: {
    title: 'தினமும் புதிய தேர்வுகள்.',
    subtitle:
      'புதிய மளிகை பொருட்கள், தானியங்கள், சமையல் எண்ணெய்கள் மற்றும் தினசரி அத்தியாவசியங்கள் உங்கள் வீட்டு வாசலுக்கு நேரடியாக.',
  },
  intro: {
    title: 'உங்கள் நம்பகமான உள்ளூர் மளிகை கடை',
    subtitle: 'புதிய காய்கறிகள், அரிசி, பருப்பு, மசாலா, பால் பொருட்கள் மற்றும் தினசரி பொருட்கள் ஒரே இடத்தில்.',
  },
  categories: {
    title: 'வகைகள் வாரியாக பாருங்கள்',
    subtitle: 'உங்கள் குடும்பத்திற்கான அத்தியாவசிய மளிகை பிரிவுகளைத் தேர்ந்தெடுக்கவும்.',
  },
  featured: {
    title: 'சிறப்புப் பொருட்கள்',
    subtitle: 'தரம் சரிபார்க்கப்பட்ட அன்றாட முக்கியப் பொருட்கள்.',
  },
  bestsellers: {
    title: 'அதிகம் விற்பனையாகும் பொருட்கள்',
    subtitle: 'உள்ளூர் குடும்பங்கள் அதிகம் ஆர்டர் செய்யும் தினசரி பொருட்கள்.',
  },
  new_arrivals: {
    title: 'புதிய வரவுகள்',
    subtitle: 'கடையில் புதிதாக சேர்க்கப்பட்ட மளிகை பொருட்கள்.',
  },
  offers: {
    title: 'சிறப்புச் சலுகைகள்',
    subtitle: 'உங்கள் தினசரி மளிகை பில்லிலிருந்து கூடுதலாக சேமிக்கவும்.',
  },
  why_choose: {
    title: 'ஏன் எங்கள் கடையைத் தேர்ந்தெடுக்க வேண்டும்?',
    subtitle: 'உள்ளூர் நம்பிக்கை, தரமான பொருட்கள் மற்றும் எளிய ஆர்டர் வசதி.',
  },
  contact: {
    title: 'கடைக்கு வரவும் அல்லது தொடர்பு கொள்ளவும்',
    subtitle: 'உடனடி உதவி, ஆர்டர் உறுதிப்படுத்தல் அல்லது மொத்த ஆர்டர்களுக்கு எங்களை அழைக்கவும்.',
  },
};

const DEFAULT_SECTIONS: HomepageSection[] = [
  {
    id: 'def-hero',
    section_key: 'hero',
    title: 'Fresh Choices, Every Day.',
    subtitle:
      'Handpicked groceries, farm-fresh staples, and daily household essentials delivered to your doorstep with Cash on Delivery.',
    section_type: 'hero',
    content: {
      primaryButtonText: 'Shop Now',
      primaryButtonLink: '/products',
      secondaryButtonText: 'Browse Categories',
      secondaryButtonLink: '/categories',
    },
    display_order: 1,
    is_enabled: true,
    created_at: '',
    updated_at: '',
  },
];

export const HomePage: React.FC = () => {
  const { t, i18n } = useTranslation(['customer', 'common']);
  const isTamil = i18n.language?.startsWith('ta');
  const { settings, deliverySettings, activeOffers } = useShopStore();
  const [sections, setSections] = useState<HomepageSection[]>(DEFAULT_SECTIONS);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const [secRes, banRes, catRes, featRes, bestRes, newRes] = await Promise.all([
          shopSettingsService.getHomepageSections(false),
          shopSettingsService.getBanners(false),
          categoryService.getCategories(false),
          productService.getProducts({ featuredOnly: true, pageSize: 8 }),
          productService.getProducts({ bestsellerOnly: true, pageSize: 8 }),
          productService.getProducts({ newArrivalOnly: true, pageSize: 8 }),
        ]);

        if (secRes.length > 0) setSections(secRes);
        setBanners(banRes);
        setCategories(catRes);
        setFeatured(featRes.products);
        setBestsellers(bestRes.products);
        setNewArrivals(newRes.products);
      } catch {
        // Fallback gracefully while showing clean UI
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const heroBanner = banners.find((b) => b.placement === 'hero');
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    isTamil
      ? `வணக்கம் ${settings.shop_name}! மளிகை பொருட்கள் பற்றி விசாரிக்க விரும்புகிறேன்.`
      : `Hello ${settings.shop_name}! I would like to enquire about groceries.`
  );

  const getSectionHeading = (sec: HomepageSection) => {
    if (isTamil && TAMIL_SECTION_DEFAULTS[sec.section_type]) {
      return TAMIL_SECTION_DEFAULTS[sec.section_type];
    }
    return { title: sec.title, subtitle: sec.subtitle };
  };

  const renderSection = (sec: HomepageSection) => {
    const localizedHead = getSectionHeading(sec);
    switch (sec.section_type) {
      case 'hero': {
        const primaryText = isTamil
          ? t('customer:hero.shopNow')
          : String(sec.content?.primaryButtonText || heroBanner?.button_text || t('customer:hero.shopNow'));
        const primaryLink = String(sec.content?.primaryButtonLink || heroBanner?.button_link || '/products');
        const secondaryText = isTamil
          ? t('customer:hero.browseCategories')
          : String(sec.content?.secondaryButtonText || t('customer:hero.browseCategories'));
        const secondaryLink = String(sec.content?.secondaryButtonLink || '/categories');

        return (
          <section
            key={sec.id}
            className="relative overflow-hidden bg-[var(--color-primary)] text-white"
          >
            {heroBanner?.image_url && (
              <img
                src={heroBanner.image_url}
                alt={heroBanner.title}
                className="absolute inset-0 h-full w-full object-cover opacity-25"
              />
            )}
            <div className="relative mx-auto max-w-7xl px-4 py-14 sm:py-20 grid lg:grid-cols-2 gap-10 items-center">
              <div className="space-y-5">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#F1E8D5]/15 border border-[#F1E8D5]/30 px-3.5 py-1 text-xs font-semibold text-[#F1E8D5]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {settings.shop_name} · {settings.tagline}
                </span>

                <h1 className="font-display fluid-hero-title font-bold text-white">
                  {isTamil ? localizedHead.title : heroBanner?.title || sec.title || settings.tagline}
                </h1>

                <p className="text-sm sm:text-base text-[#F1E8D5]/90 max-w-xl leading-relaxed">
                  {isTamil ? localizedHead.subtitle : heroBanner?.subtitle || sec.subtitle || settings.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to={primaryLink}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F1E8D5] px-6 py-3 text-sm font-bold text-[#234B36] hover:bg-white transition shadow-sm"
                  >
                    {primaryText}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to={secondaryLink}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#F1E8D5]/40 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition"
                  >
                    {secondaryText}
                  </Link>
                </div>

                <div className="pt-4 flex flex-wrap gap-5 text-xs text-[#DCE8D9]">
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="h-4 w-4" />
                    {deliverySettings.estimated_delivery_text}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    {t('customer:hero.defaultHighlight')}
                  </span>
                </div>
              </div>

              {/* Right visual card */}
              <div className="hidden lg:block">
                <div className="rounded-3xl bg-[#F1E8D5] text-[#26352B] p-7 shadow-2xl border border-white/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#A47752]">
                      {settings.shop_name}
                    </span>
                    <span className="rounded-full bg-[#DCE8D9] px-3 py-1 text-xs font-semibold text-[#234B36]">
                      {t('customer:sections.storeHours')}: {settings.opening_time} – {settings.closing_time}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#234B36]">
                    {t('customer:hero.badge')}
                  </h2>
                  <p className="text-sm text-[#26352B]/80">{settings.description}</p>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-2xl bg-white p-3.5">
                      <p className="text-xs text-[#A47752] font-medium">
                        {t('customer:cart.deliveryCharge')}
                      </p>
                      <p className="font-bold text-base text-[#234B36]">
                        {deliverySettings.delivery_charge === 0
                          ? t('customer:cart.free')
                          : formatINR(deliverySettings.delivery_charge)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white p-3.5">
                      <p className="text-xs text-[#A47752] font-medium">
                        {t('customer:hero.freeDeliveryAbove', {
                          amount: formatINR(deliverySettings.free_delivery_threshold),
                        })}
                      </p>
                      <p className="font-bold text-base text-[#234B36]">
                        {deliverySettings.free_delivery_threshold > 0
                          ? formatINR(deliverySettings.free_delivery_threshold)
                          : t('customer:cart.free')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'intro':
        return (
          <section key={sec.id} className="mx-auto max-w-7xl px-4 py-10">
            <div className="rounded-3xl bg-white border border-[#234B36]/10 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
              <div className="space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#A47752]">
                  {settings.shop_name}
                </span>
                <h2 className="font-display text-2xl font-bold text-[#234B36]">
                  {localizedHead.title}
                </h2>
                <p className="text-sm text-[#26352B]/75 max-w-2xl">{localizedHead.subtitle}</p>
              </div>
              <Link
                to="/products"
                className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#DCE8D9] px-5 py-2.5 text-sm font-semibold text-[#234B36] hover:bg-[#234B36] hover:text-white transition"
              >
                {t('customer:sections.viewAllProducts')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        );

      case 'categories': {
        const limit = Number(sec.content?.limit || 10);
        const visibleCats = categories.slice(0, limit);
        return (
          <section key={sec.id} className="mx-auto max-w-7xl px-4 py-10 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#234B36]">
                  {localizedHead.title}
                </h2>
                <p className="text-sm text-[#26352B]/70 mt-1">{localizedHead.subtitle}</p>
              </div>
              <Link
                to="/categories"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#234B36] hover:underline"
              >
                {t('customer:sections.viewAllCategories')} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {visibleCats.length === 0 ? (
              <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#26352B]/65 border border-[#234B36]/10">
                {t('customer:categories.noCategories')}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                {visibleCats.map((cat) => (
                  <CategoryCard key={cat.id} category={cat} />
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'featured':
      case 'bestsellers':
      case 'new_arrivals': {
        const list =
          sec.section_type === 'featured'
            ? featured
            : sec.section_type === 'bestsellers'
            ? bestsellers
            : newArrivals;

        if (!loading && list.length === 0) return null;

        return (
          <section key={sec.id} className="mx-auto max-w-7xl px-4 py-10 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#234B36]">
                  {localizedHead.title}
                </h2>
                <p className="text-sm text-[#26352B]/70 mt-1">{localizedHead.subtitle}</p>
              </div>
              <Link
                to="/products"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#234B36] hover:underline"
              >
                {t('customer:sections.viewAllProducts')} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div
              className={`grid gap-3 sm:gap-5 ${
                !loading && list.length === 1
                  ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
                  : 'grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
              }`}
            >
              {loading
                ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
                : list.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        );
      }

      case 'offers':
        if (activeOffers.length === 0) return null;
        return (
          <section key={sec.id} className="mx-auto max-w-7xl px-4 py-10 space-y-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#234B36]">
                {localizedHead.title}
              </h2>
              <p className="text-sm text-[#26352B]/70 mt-1">{localizedHead.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activeOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-3xl bg-[#234B36] text-white p-6 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div>
                    <span className="inline-block rounded-full bg-[#F1E8D5] px-3 py-1 text-xs font-bold text-[#234B36]">
                      {offer.discount_type === 'percentage'
                        ? `${offer.discount_value}% OFF`
                        : `${formatINR(offer.discount_value)} OFF`}
                    </span>
                    <h3 className="font-display text-xl font-bold mt-3">{offer.name}</h3>
                    <p className="text-sm text-[#F1E8D5]/90 mt-1">{offer.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-[#DCE8D9]">
                      {t('customer:cart.minOrderHint', { amount: formatINR(offer.min_order_amount) })}
                    </span>
                    <Link
                      to="/products"
                      className="rounded-xl bg-[#F1E8D5] px-4 py-2 text-xs font-bold text-[#234B36] hover:bg-white"
                    >
                      {t('customer:sections.exploreDeals')}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'why_choose': {
        const points = isTamil
          ? [
              {
                title: 'தினசரி புதிய தேர்வுகள்',
                description: 'தரம் சரிபார்க்கப்பட்ட மளிகை, அரிசி மற்றும் அன்றாட பொருட்கள்.',
              },
              {
                title: 'வெளிப்படையான COD பில்',
                description: 'பணம் செலுத்திப் பெறுதலுடன் தெளிவான விலைப்பட்டியல்.',
              },
              {
                title: 'வாட்ஸ்அப் ஆர்டர்',
                description: 'உங்கள் கூடையை நேரடியாக கடையின் வாட்ஸ்அப்பிற்கு அனுப்பவும்.',
              },
              {
                title: 'நம்பகமான உள்ளூர் சேவை',
                description: 'தினமும் அன்பான உள்ளூர் வாடிக்கையாளர் சேவை.',
              },
            ]
          : (sec.content?.points as Array<{ title: string; description: string }>) || [
              {
                title: 'Fresh Everyday Picks',
                description: 'Quality-checked groceries, grains, and essentials.',
              },
              {
                title: 'Transparent COD Billing',
                description: 'Itemized bills with Cash on Delivery.',
              },
              {
                title: 'WhatsApp Ordering',
                description: 'Send your cart directly to our shop WhatsApp.',
              },
              {
                title: 'Local Care',
                description: 'Friendly neighborhood service every day.',
              },
            ];
        return (
          <section key={sec.id} className="mx-auto max-w-7xl px-4 py-10">
            <div className="rounded-3xl bg-[#F1E8D5]/70 border border-[#A47752]/20 p-6 sm:p-10 space-y-6">
              <div className="text-center max-w-xl mx-auto">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#234B36]">
                  {localizedHead.title}
                </h2>
                <p className="text-sm text-[#26352B]/75 mt-1">{localizedHead.subtitle}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {points.map((pt) => (
                  <div key={pt.title} className="rounded-2xl bg-white p-5 shadow-xs space-y-2">
                    <CheckCircle2 className="h-6 w-6 text-[#234B36]" />
                    <h3 className="font-display text-base font-semibold text-[#234B36]">
                      {pt.title}
                    </h3>
                    <p className="text-xs text-[#26352B]/75 leading-relaxed">{pt.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'contact':
        return (
          <section key={sec.id} className="mx-auto max-w-7xl px-4 py-10">
            <div className="rounded-3xl bg-white border border-[#234B36]/10 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-[#234B36]">
                  {localizedHead.title}
                </h2>
                <p className="text-sm text-[#26352B]/75">{localizedHead.subtitle}</p>
                <p className="flex items-center gap-2 text-sm text-[#26352B]">
                  <MapPin className="h-4 w-4 text-[#A47752]" />
                  {settings.address}, {settings.city}, {settings.state} {settings.postal_code}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={`tel:${settings.phone}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#234B36]/25 px-4 py-2.5 text-sm font-semibold text-[#234B36] hover:bg-[#F1E8D5]"
                >
                  <Phone className="h-4 w-4" />
                  {t('customer:sections.callNow')}: {settings.phone}
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
                >
                  <MessageCircle className="h-4 w-4" />
                  {t('customer:sections.whatsappUs')}
                </a>
              </div>
            </div>
          </section>
        );

      case 'custom_promo':
        return (
          <section key={sec.id} className="mx-auto max-w-7xl px-4 py-6">
            <div className="rounded-3xl bg-[#DCE8D9]/70 border border-[#234B36]/15 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#234B36]">
                  {sec.title}
                </h2>
                <p className="text-sm text-[#26352B]/80 mt-1">
                  {sec.subtitle || String(sec.content?.body || '')}
                </p>
              </div>
              <Link
                to={String(sec.content?.buttonLink || '/products')}
                className="rounded-xl bg-[#234B36] px-5 py-2.5 text-sm font-semibold text-white shrink-0"
              >
                {String(sec.content?.buttonText || t('customer:hero.shopNow'))}
              </Link>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <CustomerLayout>
      <SupabaseNotice />
      {sections.map(renderSection)}
    </CustomerLayout>
  );
};
