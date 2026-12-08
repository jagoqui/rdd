import { isRecord } from '#review-capture/domain/lens-result/is-record/is-record.ts';

const sortKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item: unknown) => sortKeys(item));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, sortKeys(value[key])]),
    );
  }
  return value;
};

export const canonicalizeLensResult = (value: unknown): string => JSON.stringify(sortKeys(value));
