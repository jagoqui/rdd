import type { ConsentCatalog } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog.model.ts';
import { CONSENT_CATALOG_EN } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog-en.constants.ts';
import { CONSENT_CATALOG_ES } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog-es.constants.ts';
import type { ConsentLocale } from '#consent/domain/consent-locale/consent-locale.model.ts';

export const CONSENT_CATALOGS: Readonly<Record<ConsentLocale, ConsentCatalog>> = {
  en: CONSENT_CATALOG_EN,
  es: CONSENT_CATALOG_ES,
};
