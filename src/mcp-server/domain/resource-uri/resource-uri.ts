import { SCHEMA_URI_PREFIX } from '#mcp-server/domain/resource-uri/resource-uri.constants.ts';

export const schemaResourceUri = (name: string): string => `${SCHEMA_URI_PREFIX}${encodeURIComponent(name)}`;

export const schemaNameOfUri = (uri: string): string | undefined => {
  const segment = uri.startsWith(SCHEMA_URI_PREFIX) ? uri.slice(SCHEMA_URI_PREFIX.length) : '';
  try {
    return segment === '' ? undefined : decodeURIComponent(segment);
  } catch {
    return undefined;
  }
};
