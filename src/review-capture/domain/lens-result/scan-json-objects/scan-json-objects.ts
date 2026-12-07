import { isRecord } from '#review-capture/domain/lens-result/is-record/is-record.ts';
import type { JsonCandidate, JsonScan } from '#review-capture/domain/lens-result/lens-result.model.ts';

interface ScanState {
  start: number;
  depth: number;
  inString: boolean;
  escaped: boolean;
  readonly candidates: Array<JsonCandidate>;
  readonly census: JsonScan['census'];
}

const parseFragment = (fragment: string): Record<string, unknown> | undefined => {
  try {
    return [JSON.parse(fragment)].find(isRecord);
  } catch {
    return undefined;
  }
};

const closeObject = (state: ScanState, raw: string, index: number): void => {
  state.census.objectsClosed += 1;
  state.census.lastStructuralEnd = index + 1;
  state.depth -= 1;
  if (state.depth > 0) {
    return;
  }
  const value = parseFragment(raw.slice(state.start, index + 1));
  if (value !== undefined) {
    state.candidates.push({ start: state.start, end: index + 1, value });
  }
  state.start = -1;
};

const scanInside = (state: ScanState, raw: string, index: number): void => {
  const char = raw.charAt(index);
  if (state.inString) {
    if (state.escaped) {
      state.escaped = false;
    } else if (char === '\\') {
      state.escaped = true;
    } else if (char === '"') {
      state.inString = false;
    }
    return;
  }
  if (char === '"') {
    state.inString = true;
  } else if (char === '[' || char === ']') {
    state.census[char === '[' ? 'arraysOpened' : 'arraysClosed'] += 1;
    state.census.lastStructuralEnd = index + 1;
  } else if (char === '{') {
    state.depth += 1;
    state.census.objectsOpened += 1;
    state.census.lastStructuralEnd = index + 1;
  } else if (char === '}') {
    closeObject(state, raw, index);
  }
};

export const scanJsonObjects = (raw: string): JsonScan => {
  const state: ScanState = {
    start: -1,
    depth: 0,
    inString: false,
    escaped: false,
    candidates: [],
    census: { objectsOpened: 0, objectsClosed: 0, arraysOpened: 0, arraysClosed: 0, lastStructuralEnd: 0 },
  };
  for (let index = 0; index < raw.length; index += 1) {
    if (state.depth > 0) {
      scanInside(state, raw, index);
    } else if (raw.charAt(index) === '{') {
      Object.assign(state, { start: index, depth: 1, inString: false, escaped: false });
      state.census.objectsOpened += 1;
      state.census.lastStructuralEnd = index + 1;
    }
  }
  return { candidates: state.candidates, depth: state.depth, openStart: state.start, census: state.census };
};
