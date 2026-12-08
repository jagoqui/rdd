import { hasExcludedRiskSegment } from '#assessment/domain/risk-evidence/has-excluded-risk-segment/has-excluded-risk-segment.ts';

describe('hasExcludedRiskSegment', () => {
  it.each([
    'docs/run.sh',
    'src/Docs/guide.ts',
    'testdata/service-token.ts',
    'fixture/a.ts',
    'fixtures/service-token.ts',
    'src/__fixtures__/a.ts',
    'a/b/FIXTURES/c.ts',
  ])('excludes %s', (path) => {
    expect(hasExcludedRiskSegment(path)).toBe(true);
  });

  it.each(['src/app.ts', 'documents/a.ts', 'src/fixtures.ts', 'tests/a.ts'])('keeps %s', (path) => {
    expect(hasExcludedRiskSegment(path)).toBe(false);
  });
});
