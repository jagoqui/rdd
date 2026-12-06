const IDENTIFIER_CHARACTER = /[A-Za-z0-9_$]/;

export const startsWithKeyword = (value: string, keyword: string): boolean => {
  if (!value.startsWith(keyword)) {
    return false;
  }
  const next = value.charAt(keyword.length);
  return next === '' || !IDENTIFIER_CHARACTER.test(next);
};
