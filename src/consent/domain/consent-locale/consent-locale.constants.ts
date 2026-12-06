import type { ConsentLocale } from '#consent/domain/consent-locale/consent-locale.model.ts';

export const DEFAULT_CONSENT_LOCALE: ConsentLocale = 'en';

export const SUPPORTED_CONSENT_LOCALES: ReadonlyArray<ConsentLocale> = ['en', 'es'];
