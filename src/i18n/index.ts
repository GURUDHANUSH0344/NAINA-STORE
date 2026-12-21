import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enCommon from './locales/en/common.json';
import enCustomer from './locales/en/customer.json';
import enAdmin from './locales/en/admin.json';
import taCommon from './locales/ta/common.json';
import taCustomer from './locales/ta/customer.json';
import taAdmin from './locales/ta/admin.json';

export const LANGUAGE_STORAGE_KEY = 'naina-store-language-v1';

export interface SupportedLanguage {
  code: 'en' | 'ta';
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
];

export type AppLanguageCode = SupportedLanguage['code'];

function readInitialLanguage(): AppLanguageCode {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'ta' || saved === 'en') return saved;
  } catch {
    // Ignore storage read failures
  }
  return 'en';
}

const initialLng = readInitialLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    en: {
      common: enCommon,
      customer: enCustomer,
      admin: enAdmin,
    },
    ta: {
      common: taCommon,
      customer: taCustomer,
      admin: taAdmin,
    },
  },
  lng: initialLng,
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'customer', 'admin'],
  interpolation: {
    escapeValue: false,
  },
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLng;
}

export async function changeAppLanguage(code: AppLanguageCode): Promise<void> {
  await i18n.changeLanguage(code);
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // Ignore storage write failures
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = code;
  }
}

export default i18n;
