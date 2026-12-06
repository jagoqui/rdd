import { bytesToHex } from '#snapshot/domain/bytes/bytes-to-hex/bytes-to-hex.ts';
import { RepositoryFeatureUnsupportedError } from '#snapshot/domain/refusal/repository-feature-unsupported-error/repository-feature-unsupported.error.ts';

const utf8 = new TextDecoder('utf-8', { fatal: true });

export const decodeIndexPath = (bytes: Uint8Array): string => {
  try {
    return utf8.decode(bytes);
  } catch {
    throw new RepositoryFeatureUnsupportedError('non-utf8-path', { detail: bytesToHex(bytes) });
  }
};
