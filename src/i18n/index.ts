import { useLocaleStore } from '@/store/useLocaleStore';
import { pt } from './translations/pt';
import { en } from './translations/en';
import { de } from './translations/de';
import { es } from './translations/es';
import { fr } from './translations/fr';
import { it } from './translations/it';
import type { AppLanguage } from '@/store/useLocaleStore';
import type { TranslationKeys } from './translations/pt';

const translations: Record<AppLanguage, TranslationKeys> = { pt, en, de, es, fr, it };

export function useTranslation() {
  const language = useLocaleStore((s) => s.language);
  const t = translations[language] ?? translations.en;
  return { t, language };
}

// Non-hook version for use outside components (e.g. services)
export function getTranslation(language: AppLanguage): TranslationKeys {
  return translations[language] ?? translations.en;
}

export type { TranslationKeys };
