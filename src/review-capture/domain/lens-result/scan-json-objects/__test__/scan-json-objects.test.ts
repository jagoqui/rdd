import { scanJsonObjects } from '#review-capture/domain/lens-result/scan-json-objects/scan-json-objects.ts';

describe('scanJsonObjects', () => {
  it('finds one object between prose and keeps its parsed value', () => {
    const raw = 'I inspected the frozen candidate.\n{"findings":[],"evidence":["brace } inside string"]}\nDone.';

    const scan = scanJsonObjects(raw);

    expect(scan.depth).toBe(0);
    expect(scan.candidates).toHaveLength(1);
    expect(raw.slice(scan.candidates[0]?.start, scan.candidates[0]?.end)).toBe(
      '{"findings":[],"evidence":["brace } inside string"]}',
    );
    expect(scan.candidates[0]?.value).toEqual({ findings: [], evidence: ['brace } inside string'] });
  });

  it('finds every top-level object', () => {
    const scan = scanJsonObjects('before {"findings":[]} between {"evidence":[]} after');

    expect(scan.candidates.map((candidate) => candidate.value)).toEqual([{ findings: [] }, { evidence: [] }]);
  });

  it('skips a balanced block that is not valid JSON', () => {
    const scan = scanJsonObjects('note {not json} then {"a":1}');

    expect(scan.candidates.map((candidate) => candidate.value)).toEqual([{ a: 1 }]);
  });

  it('honours escaped quotes inside strings', () => {
    const scan = scanJsonObjects(String.raw`{"a":"quote \" and } brace","b":2}`);

    expect(scan.candidates.map((candidate) => candidate.value)).toEqual([{ a: 'quote " and } brace', b: 2 }]);
  });

  it('reports the open depth and the census of an unclosed payload', () => {
    const scan = scanJsonObjects('{"findings":[{"id":"R3-001","proof_refs":["x"');

    expect(scan.candidates).toEqual([]);
    expect(scan.depth).toBe(2);
    expect(scan.openStart).toBe(0);
    expect(scan.census).toEqual({
      objectsOpened: 2,
      objectsClosed: 0,
      arraysOpened: 2,
      arraysClosed: 0,
      lastStructuralEnd: 42,
    });
  });

  it('counts closed arrays and tracks nested objects', () => {
    const scan = scanJsonObjects('{"subject_hash":"sha256:0","inspection":{"status":"completed","paths":["a.go"]');

    expect(scan.depth).toBe(2);
    expect(scan.census).toEqual({
      objectsOpened: 2,
      objectsClosed: 0,
      arraysOpened: 1,
      arraysClosed: 1,
      lastStructuralEnd: 78,
    });
  });

  it('has no object start in plain prose', () => {
    const scan = scanJsonObjects('I inspected the candidate and found nothing to report.');

    expect(scan).toEqual({
      candidates: [],
      depth: 0,
      openStart: -1,
      census: { objectsOpened: 0, objectsClosed: 0, arraysOpened: 0, arraysClosed: 0, lastStructuralEnd: 0 },
    });
  });

  it('skips a top-level array and stray closing braces', () => {
    const scan = scanJsonObjects('[1,2] } {"a":1}');

    expect(scan.candidates.map((candidate) => candidate.value)).toEqual([{ a: 1 }]);
  });
});
