import { describeJsonCensus } from '#review-capture/domain/lens-result/describe-json-census/describe-json-census.ts';
import { extractJsonObject } from '#review-capture/domain/lens-result/extract-json-object/extract-json-object.ts';
import type { JsonScan } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { objectAfterTaggedProse } from '#review-capture/domain/lens-result/object-after-tagged-prose/object-after-tagged-prose.ts';
import { scanJsonObjects } from '#review-capture/domain/lens-result/scan-json-objects/scan-json-objects.ts';

vi.mock('#review-capture/domain/lens-result/scan-json-objects/scan-json-objects.ts');
vi.mock('#review-capture/domain/lens-result/describe-json-census/describe-json-census.ts');
vi.mock('#review-capture/domain/lens-result/object-after-tagged-prose/object-after-tagged-prose.ts');

const census = { objectsOpened: 1, objectsClosed: 0, arraysOpened: 0, arraysClosed: 0, lastStructuralEnd: 1 };
const scan = (overrides: Partial<JsonScan> = {}): JsonScan => ({
  candidates: [],
  depth: 0,
  openStart: -1,
  census,
  ...overrides,
});
const candidate = (value: Record<string, unknown>) => ({ start: 2, end: 9, value });

describe('extractJsonObject', () => {
  beforeEach(() => {
    vi.mocked(describeJsonCensus).mockReturnValue('census text');
    vi.mocked(objectAfterTaggedProse).mockReturnValue(undefined);
  });

  it('returns the single candidate with its trimmed JSON text', () => {
    vi.mocked(scanJsonObjects).mockReturnValue(scan({ candidates: [candidate({ a: 1 })] }));

    expect(extractJsonObject('x {"a":1} y', 4096)).toEqual({ kind: 'extracted', json: '{"a":1}', value: { a: 1 } });
  });

  it('rejects two candidates as ambiguous', () => {
    vi.mocked(scanJsonObjects).mockReturnValue(scan({ candidates: [candidate({ a: 1 }), candidate({ b: 2 })] }));

    expect(extractJsonObject('x', 4096)).toEqual({
      kind: 'rejected',
      reason: 'ambiguous',
      detail: 'reviewer output contains multiple JSON objects',
    });
  });

  it('rejects a payload without a candidate as incomplete and names the census', () => {
    vi.mocked(scanJsonObjects).mockReturnValue(scan());

    expect(extractJsonObject('prose', 4096)).toEqual({
      kind: 'rejected',
      reason: 'incomplete',
      detail: 'reviewer output contains no complete JSON object: census text',
    });
    expect(describeJsonCensus).toHaveBeenCalledWith(census, 5);
  });

  it('rejects an unclosed trailing object even when a complete one came first', () => {
    vi.mocked(scanJsonObjects).mockReturnValue(scan({ candidates: [candidate({ a: 1 })], depth: 1, openStart: 20 }));

    expect(extractJsonObject('{"a":1} {"b"', 4096)).toMatchObject({ kind: 'rejected', reason: 'incomplete' });
    expect(objectAfterTaggedProse).not.toHaveBeenCalled();
  });

  it('promotes the object after a tagged prose block when nothing else completed', () => {
    vi.mocked(scanJsonObjects).mockReturnValue(scan({ depth: 1, openStart: 9 }));
    vi.mocked(objectAfterTaggedProse).mockReturnValue({ findings: [] });

    expect(extractJsonObject('<think>{</think>{"findings":[]}', 4096)).toEqual({
      kind: 'extracted',
      json: '{"findings":[]}',
      value: { findings: [] },
    });
    expect(objectAfterTaggedProse).toHaveBeenCalledWith('<think>{</think>{"findings":[]}', 9);
  });

  it.each(['', '   \n\t'])('rejects the blank output %j as incomplete without scanning', (raw) => {
    expect(extractJsonObject(raw, 4096)).toMatchObject({ kind: 'rejected', reason: 'incomplete' });
    expect(scanJsonObjects).not.toHaveBeenCalled();
  });

  it('rejects a non positive bound as incomplete', () => {
    expect(extractJsonObject('{"a":1}', 0)).toMatchObject({ kind: 'rejected', reason: 'incomplete' });
  });

  it('rejects output over the byte bound as oversized, counting bytes not characters', () => {
    expect(extractJsonObject('ééé', 5)).toEqual({
      kind: 'rejected',
      reason: 'oversized',
      detail: 'reviewer output has 6 bytes, over the bound of 5',
    });
    expect(scanJsonObjects).not.toHaveBeenCalled();
  });

  it('accepts output exactly at the byte bound', () => {
    vi.mocked(scanJsonObjects).mockReturnValue(scan({ candidates: [candidate({ a: 1 })] }));

    expect(extractJsonObject('ééé', 6)).toMatchObject({ kind: 'extracted' });
  });
});
