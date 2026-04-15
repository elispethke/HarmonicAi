import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

// ─── Types ────────────────────────────────────────────────────────────────────

export type AppLanguage = 'pt' | 'en' | 'de' | 'es' | 'fr' | 'it';
export type AppCurrency = 'BRL' | 'EUR' | 'USD' | 'GBP' | 'ARS' | 'MXN';

export interface CurrencyConfig {
  code: AppCurrency;
  symbol: string;
  label: string;
  prices: { pro: string; premium: string; proYear: string; premiumYear: string };
}

export const CURRENCIES: Record<AppCurrency, CurrencyConfig> = {
  BRL: { code: 'BRL', symbol: 'R$', label: 'Real (R$)',    prices: { pro: 'R$19,90', premium: 'R$39,90', proYear: 'R$149',  premiumYear: 'R$299' } },
  EUR: { code: 'EUR', symbol: '€',  label: 'Euro (€)',     prices: { pro: '€4,99',  premium: '€9,99',  proYear: '€39',   premiumYear: '€79'  } },
  USD: { code: 'USD', symbol: '$',  label: 'Dollar ($)',   prices: { pro: '$4.99',  premium: '$9.99',  proYear: '$39',   premiumYear: '$79'  } },
  GBP: { code: 'GBP', symbol: '£',  label: 'Pound (£)',    prices: { pro: '£3.99',  premium: '£7.99',  proYear: '£32',   premiumYear: '£64'  } },
  ARS: { code: 'ARS', symbol: '$',  label: 'Peso AR ($)',  prices: { pro: '$1.990', premium: '$3.990', proYear: '$14.900', premiumYear: '$29.900' } },
  MXN: { code: 'MXN', symbol: '$',  label: 'Peso MX ($)',  prices: { pro: '$89',    premium: '$179',   proYear: '$699',  premiumYear: '$1.399' } },
};

export const LANGUAGES: Record<AppLanguage, string> = {
  pt: 'Português',
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  it: 'Italiano',
};

// Detect best default from device locale
function detectLanguage(): AppLanguage {
  const locale = Localization.getLocales()[0]?.languageCode ?? 'en';
  const map: Record<string, AppLanguage> = { pt: 'pt', en: 'en', de: 'de', es: 'es', fr: 'fr', it: 'it' };
  return map[locale] ?? 'en';
}

// Detect default currency from device region
function detectCurrency(): AppCurrency {
  const region = Localization.getLocales()[0]?.regionCode ?? 'US';
  const map: Record<string, AppCurrency> = {
    BR: 'BRL',
    DE: 'EUR', AT: 'EUR', FR: 'EUR', IT: 'EUR', ES: 'EUR', PT: 'EUR',
    NL: 'EUR', BE: 'EUR', FI: 'EUR', IE: 'EUR', GR: 'EUR', LU: 'EUR',
    GB: 'GBP',
    AR: 'ARS',
    MX: 'MXN',
  };
  return map[region] ?? 'USD';
}

// ─── Store ────────────────────────────────────────────────────────────────────

interface LocaleStore {
  language: AppLanguage;
  currency: AppCurrency;
  setLanguage: (lang: AppLanguage) => void;
  setCurrency: (currency: AppCurrency) => void;
  hydrate: () => Promise<void>;
}

const STORAGE_KEY = '@harmoniqai/locale';

export const useLocaleStore = create<LocaleStore>((set) => ({
  language: detectLanguage(),
  currency: detectCurrency(),

  setLanguage: async (language) => {
    set({ language });
    const stored = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
    const current = stored ? JSON.parse(stored) : {};
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, language })).catch(() => null);
  },

  setCurrency: async (currency) => {
    set({ currency });
    const stored = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
    const current = stored ? JSON.parse(stored) : {};
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, currency })).catch(() => null);
  },

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const { language, currency } = JSON.parse(raw);
      set({
        ...(language ? { language } : {}),
        ...(currency ? { currency } : {}),
      });
    } catch {}
  },
}));
