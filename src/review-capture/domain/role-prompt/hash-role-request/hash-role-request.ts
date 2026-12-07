import { canonicalJson } from '#review-capture/domain/role-prompt/canonical-json/canonical-json.ts';
import { digestText } from '#review-capture/domain/role-prompt/digest-text/digest-text.ts';

export const hashRoleRequest = (domain: string, value: unknown): string =>
  digestText(`${domain}\0${canonicalJson(value)}`);
