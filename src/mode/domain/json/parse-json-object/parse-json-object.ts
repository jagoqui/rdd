import { isJsonObject } from '#mode/domain/json/is-json-object/is-json-object.ts';

const strictUtf8 = new TextDecoder('utf-8', { fatal: true });

export const parseJsonObject = (bytes: Uint8Array): Readonly<Record<string, unknown>> | undefined => {
  try {
    const value: unknown = JSON.parse(strictUtf8.decode(bytes));
    return isJsonObject(value) ? value : undefined;
  } catch {
    return undefined;
  }
};
