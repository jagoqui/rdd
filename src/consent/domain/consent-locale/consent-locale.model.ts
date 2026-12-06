export type ConsentLocale = 'en' | 'es';

export interface NormalizedConsentLocale {
  readonly locale: ConsentLocale;
  readonly fallback: boolean;
}
