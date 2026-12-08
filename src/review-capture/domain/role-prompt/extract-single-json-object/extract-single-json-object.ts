import { ROLE_RESULT_LIMIT_BYTES } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';
import type { JsonObjectExtraction } from '#review-capture/domain/role-prompt/role-prompt.model.ts';

interface Scan {
  readonly depth: number;
  readonly start: number;
  readonly inString: boolean;
  readonly escaped: boolean;
}

const OUTSIDE: Scan = { depth: 0, start: 0, inString: false, escaped: false };

const stepInString = (scan: Scan, char: string): Scan => {
  if (scan.escaped) {
    return { ...scan, escaped: false };
  }
  if (char === '\\') {
    return { ...scan, escaped: true };
  }
  return char === '"' ? { ...scan, inString: false } : scan;
};

const stepInObject = (scan: Scan, char: string): Scan => {
  if (char === '"') {
    return { ...scan, inString: true };
  }
  if (char === '{') {
    return { ...scan, depth: scan.depth + 1 };
  }
  return char === '}' ? { ...scan, depth: scan.depth - 1 } : scan;
};

const step = (scan: Scan, char: string, index: number): Scan => {
  if (scan.depth === 0) {
    return char === '{' ? { depth: 1, start: index, inString: false, escaped: false } : scan;
  }
  return scan.inString ? stepInString(scan, char) : stepInObject(scan, char);
};

const parseObject = (fragment: string): Record<string, unknown> | undefined => {
  try {
    const parsed: Record<string, unknown> = JSON.parse(fragment);
    return parsed;
  } catch {
    return undefined;
  }
};

const collectObjects = (text: string): ReadonlyArray<Record<string, unknown>> => {
  const objects: Array<Record<string, unknown>> = [];
  let scan = OUTSIDE;
  for (let index = 0; index < text.length; index += 1) {
    const next = step(scan, text.charAt(index), index);
    if (scan.depth > 0 && next.depth === 0) {
      const object = parseObject(text.slice(scan.start, index + 1));
      if (object !== undefined) {
        objects.push(object);
      }
    }
    scan = next;
  }
  return objects;
};

export const extractSingleJsonObject = (raw: string): JsonObjectExtraction => {
  if (Buffer.byteLength(raw, 'utf8') > ROLE_RESULT_LIMIT_BYTES) {
    return { kind: 'rejected', reason: 'oversized' };
  }
  const [first, ...others] = collectObjects(raw);
  if (first === undefined) {
    return { kind: 'rejected', reason: 'incomplete' };
  }
  return others.length > 0 ? { kind: 'rejected', reason: 'ambiguous' } : { kind: 'extracted', value: first };
};
