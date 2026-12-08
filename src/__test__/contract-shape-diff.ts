import type { DiffOptions } from '#__test__/contract-shape-diff.model.ts';

const DIGEST_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/sha256:[0-9a-f]{64}/gu, 'sha256:<hex>'],
  [/\b[0-9a-f]{40}\b/gu, '<git-oid>'],
  [/review-[0-9a-f]{16}\b/gu, 'review-<id>'],
];
const MAX_TOKEN_LENGTH = 72;

interface Shape {
  readonly tokens: Set<string>;
  readonly keys: Map<string, Shape>;
}

const emptyShape = (): Shape => ({ tokens: new Set(), keys: new Map() });

const tokenOf = (value: string | number | boolean | null): string => {
  if (typeof value !== 'string') {
    return String(value);
  }
  const normalised = DIGEST_PATTERNS.reduce((text, [pattern, label]) => text.replace(pattern, label), value);
  return normalised.length > MAX_TOKEN_LENGTH ? `${normalised.slice(0, MAX_TOKEN_LENGTH)}...` : normalised;
};

const mergeInto = (target: Shape, source: Shape): void => {
  for (const token of source.tokens) {
    target.tokens.add(token);
  }
  for (const [key, inner] of source.keys) {
    const existing = target.keys.get(key) ?? emptyShape();
    mergeInto(existing, inner);
    target.keys.set(key, existing);
  }
};

const shapeOf = (value: unknown, path: string, opaque: ReadonlyArray<string>): Shape => {
  const shape = emptyShape();
  if (Array.isArray(value)) {
    if (value.length === 0) {
      shape.tokens.add('[]');
    }
    const element = emptyShape();
    for (const item of value) {
      mergeInto(element, shapeOf(item, `${path}[]`, opaque));
    }
    if (value.length > 0) {
      shape.keys.set('[]', element);
    }
  } else if (typeof value === 'object' && value !== null) {
    if (Object.keys(value).length === 0) {
      shape.tokens.add('{}');
    }
    for (const [key, inner] of Object.entries(value)) {
      shape.keys.set(key, shapeOf(inner, path === '' ? key : `${path}.${key}`, opaque));
    }
  } else if (value === null || typeof value === 'boolean' || typeof value === 'string' || typeof value === 'number') {
    shape.tokens.add(opaque.includes(path) ? '<opaque>' : tokenOf(value));
  }
  return shape;
};

const join = (path: string, key: string): string => {
  if (key === '[]') {
    return `${path}[]`;
  }
  return path === '' ? key : `${path}.${key}`;
};

const compare = (fixture: Shape, actual: Shape, path: string, found: Array<string>): void => {
  for (const token of fixture.tokens) {
    if (!actual.tokens.has(token)) {
      found.push(`${path || '$'} -${token}`);
    }
  }
  for (const token of actual.tokens) {
    if (!fixture.tokens.has(token)) {
      found.push(`${path || '$'} +${token}`);
    }
  }
  for (const key of new Set([...fixture.keys.keys(), ...actual.keys.keys()])) {
    const expected = fixture.keys.get(key);
    const emitted = actual.keys.get(key);
    if (expected === undefined || emitted === undefined) {
      found.push(`${expected === undefined ? 'extra' : 'missing'} ${join(path, key)}`);
    } else {
      compare(expected, emitted, join(path, key), found);
    }
  }
};

// Every way the emitted wire departs from the reference fixture, as sorted stable lines:
// `missing <path>` and `extra <path>` for keys, `<path> -<token>` and `<path> +<token>` for values.
export const differencesBetween = (fixture: unknown, emitted: unknown, options: DiffOptions = {}): Array<string> => {
  const opaque = options.opaque ?? [];
  const found: Array<string> = [];
  compare(shapeOf(fixture, '', opaque), shapeOf(emitted, '', opaque), '', found);
  return found.sort();
};
