import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';

const sortKeys = (_key: string, value: unknown): unknown =>
  isRecord(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))) : value;

export const canonicalJson = (value: unknown): string => JSON.stringify(value, sortKeys);
