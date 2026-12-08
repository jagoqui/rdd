import { normalizeConsentLocale } from '#consent/domain/consent-locale/normalize-consent-locale/normalize-consent-locale.ts';

describe('normalizeConsentLocale', () => {
  it.each([undefined, '', '   '])('defaults to English without a fallback when the locale is %j', (requested) => {
    expect(normalizeConsentLocale(requested)).toEqual({ locale: 'en', fallback: false });
  });

  it.each(['en', 'EN', ' en ', 'en-US', 'en_GB'])('keeps English for %j', (requested) => {
    expect(normalizeConsentLocale(requested)).toEqual({ locale: 'en', fallback: false });
  });

  it.each(['es', 'ES', 'es-CO', 'es_419', 'es-MX'])('reduces the language tag %j to Spanish', (requested) => {
    expect(normalizeConsentLocale(requested)).toEqual({ locale: 'es', fallback: false });
  });

  it.each(['fr', 'pt-BR', 'de_DE', 'xx-es', 'zzz'])('falls back to English and flags it for %j', (requested) => {
    expect(normalizeConsentLocale(requested)).toEqual({ locale: 'en', fallback: true });
  });
});
