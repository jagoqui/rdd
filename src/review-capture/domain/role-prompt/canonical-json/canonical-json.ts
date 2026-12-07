import { isPlainRecord } from '#review-capture/domain/role-prompt/is-plain-record/is-plain-record.ts';

const sortKeys = (_key: string, value: unknown): unknown =>
  isPlainRecord(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))) : value;

export const canonicalJson = (value: unknown): string => JSON.stringify(value, sortKeys);
