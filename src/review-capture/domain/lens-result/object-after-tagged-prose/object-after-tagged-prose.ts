import { isRecord } from '#review-capture/domain/lens-result/is-record/is-record.ts';

const TAG_NAME = /^[a-z]+$/;

const parseObject = (text: string): Record<string, unknown> | undefined => {
  try {
    const value: unknown = JSON.parse(text);
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
};

export const objectAfterTaggedProse = (raw: string, openBrace: number): Record<string, unknown> | undefined => {
  const trimmed = raw.trimStart();
  if (!trimmed.startsWith('<')) {
    return undefined;
  }
  const tagEnd = trimmed.indexOf('>');
  const tag = tagEnd < 0 ? '' : trimmed.slice(1, tagEnd);
  if (!TAG_NAME.test(tag)) {
    return undefined;
  }
  const body = trimmed.slice(tagEnd + 1);
  const closing = body.indexOf(`</${tag}>`);
  if (closing < 0 || openBrace >= raw.length - body.length + closing) {
    return undefined;
  }
  return parseObject(body.slice(closing + tag.length + 3).trim());
};
