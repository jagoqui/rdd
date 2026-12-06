import {
  DEFAULT_CONSENT_LOCALE,
  SUPPORTED_CONSENT_LOCALES,
} from '#consent/domain/consent-locale/consent-locale.constants.ts';
import type { NormalizedConsentLocale } from '#consent/domain/consent-locale/consent-locale.model.ts';

const LANGUAGE_SEPARATOR = /[-_]/u;

export const normalizeConsentLocale = (requested: string | undefined): NormalizedConsentLocale => {
  const tag = (requested ?? '').trim().toLowerCase();
  if (tag === '') {
    return { locale: DEFAULT_CONSENT_LOCALE, fallback: false };
  }
  const language = tag.split(LANGUAGE_SEPARATOR)[0];
  const supported = SUPPORTED_CONSENT_LOCALES.find((locale) => locale === language);
  return supported === undefined
    ? { locale: DEFAULT_CONSENT_LOCALE, fallback: true }
    : { locale: supported, fallback: false };
};
