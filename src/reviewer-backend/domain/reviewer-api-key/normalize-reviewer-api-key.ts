const HEADER_SAFE_KEY = /^[!-~]+$/u;

// A key is usable only when it can travel as an Authorization header value; anything else is no key at all.
export const normalizeReviewerApiKey = (raw: string | undefined): string | undefined => {
  const key = raw?.trim();
  return key !== undefined && HEADER_SAFE_KEY.test(key) ? key : undefined;
};
