import { parseInspection } from '#review-capture/domain/lens-result/parse-inspection/parse-inspection.ts';

describe('parseInspection', () => {
  it('parses a completed inspection', () => {
    expect(parseInspection({ status: 'completed', paths: ['a.go', 'b.go'] })).toEqual({
      kind: 'parsed',
      value: { status: 'completed', paths: ['a.go', 'b.go'] },
    });
  });

  it.each(['incomplete', 'ambiguous', 'out_of_scope', 'binding_mismatch'])(
    'keeps the typed status %s and its trimmed reason',
    (status) => {
      expect(parseInspection({ status, paths: [], reason: '  the sandbox denied the read  ' })).toEqual({
        kind: 'parsed',
        value: { status, paths: [], reason: 'the sandbox denied the read' },
      });
    },
  );

  it.each([
    ['not an object', 'x', 'malformed', 'inspection must be an object'],
    ['an array', [], 'malformed', 'inspection must be an object'],
    ['an unknown key', { status: 'completed', paths: [], extra: 1 }, 'unknown_field', 'inspection.extra'],
    ['a missing status', { paths: [] }, 'malformed', 'inspection.status is not a supported status'],
    [
      'the legacy unavailable status',
      { status: 'unavailable', paths: [] },
      'malformed',
      'inspection.status is not a supported status',
    ],
    [
      'a missing paths array',
      { status: 'completed' },
      'malformed',
      'inspection.paths must be an array of non empty strings',
    ],
    [
      'a paths array with a non string',
      { status: 'completed', paths: [1] },
      'malformed',
      'inspection.paths must be an array of non empty strings',
    ],
    [
      'a paths array with an empty string',
      { status: 'completed', paths: [''] },
      'malformed',
      'inspection.paths must be an array of non empty strings',
    ],
    [
      'a blank reason',
      { status: 'incomplete', paths: [], reason: '   ' },
      'malformed',
      'inspection.reason must be a non empty string',
    ],
    [
      'a non string reason',
      { status: 'incomplete', paths: [], reason: 3 },
      'malformed',
      'inspection.reason must be a non empty string',
    ],
  ])('rejects %s', (_name, value, reason, detail) => {
    expect(parseInspection(value)).toEqual({ kind: 'rejected', reason, detail });
  });
});
