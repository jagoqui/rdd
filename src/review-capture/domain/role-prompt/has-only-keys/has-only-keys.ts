export const hasOnlyKeys = (record: Record<string, unknown>, allowed: ReadonlyArray<string>): boolean =>
  Object.keys(record).every((key) => allowed.includes(key));
