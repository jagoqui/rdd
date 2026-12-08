export const findUnknownKey = (record: Record<string, unknown>, allowed: ReadonlyArray<string>): string | undefined =>
  Object.keys(record).find((key) => !allowed.includes(key));
