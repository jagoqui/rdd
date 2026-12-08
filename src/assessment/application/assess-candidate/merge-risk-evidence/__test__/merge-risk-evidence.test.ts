import { mergeRiskEvidence } from '#assessment/application/assess-candidate/merge-risk-evidence/merge-risk-evidence.ts';

const hot = { code: 'hot_path', signal: 'auth', path: 'a' } as const;
const sink = { code: 'dangerous_sink', signal: 'dangerous_sink', path: 'b' } as const;

describe('mergeRiskEvidence', () => {
  it('keeps the path evidence untouched when the content scan finds nothing', () => {
    const fallback = { code: 'executable_change', path: 'c' } as const;

    expect(mergeRiskEvidence([fallback], [])).toEqual([fallback]);
  });

  it.each(['non_executable_only', 'configuration_change', 'executable_change', 'empty_content'] as const)(
    'drops the %s fallback once the content scan found evidence',
    (code) => {
      expect(mergeRiskEvidence([{ code }, hot], [sink])).toEqual([sink, hot]);
    },
  );
});
