import { createDiffStat } from '#assessment/domain/risk-evidence/__test__/diff-stat.fixture.ts';
import { hasExcludedRiskSegment } from '#assessment/domain/risk-evidence/has-excluded-risk-segment/has-excluded-risk-segment.ts';
import { isConfigurationReviewPath } from '#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts';
import { isSemanticRiskEligible } from '#assessment/domain/risk-evidence/is-semantic-risk-eligible/is-semantic-risk-eligible.ts';

vi.mock('#assessment/domain/risk-evidence/has-excluded-risk-segment/has-excluded-risk-segment.ts');
vi.mock('#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts');

describe('isSemanticRiskEligible', () => {
  beforeEach(() => {
    vi.mocked(hasExcludedRiskSegment).mockReturnValue(false);
    vi.mocked(isConfigurationReviewPath).mockReturnValue(false);
  });

  it.each(['src/app.go', 'src/app.TS', 'tools/run.sh', 'a/b.py', 'a/b.kts'])('accepts the source file %s', (path) => {
    expect(isSemanticRiskEligible(createDiffStat({ path }))).toBe(true);
  });

  it('accepts a configuration path whose extension is not a source extension', () => {
    vi.mocked(isConfigurationReviewPath).mockReturnValue(true);

    expect(isSemanticRiskEligible(createDiffStat({ path: 'config/app.yaml' }))).toBe(true);
    expect(isConfigurationReviewPath).toHaveBeenCalledWith('config/app.yaml');
  });

  it.each(['service-token.mdx', 'service-token-requirements.txt', 'tools/run', 'src/app.ts.txt'])(
    'rejects %s, which is neither source nor configuration',
    (path) => {
      expect(isSemanticRiskEligible(createDiffStat({ path }))).toBe(false);
    },
  );

  it.each([
    ['a zero change', { additions: 0, deletions: 0 }],
    ['a binary file', { binary: true }],
    ['a mode-only change', { modeOnly: true }],
    ['a generated file', { generated: true }],
  ])('rejects %s', (_name, overrides) => {
    expect(isSemanticRiskEligible(createDiffStat({ path: 'src/app.ts', ...overrides }))).toBe(false);
  });

  it('accepts a deletion-only change', () => {
    expect(isSemanticRiskEligible(createDiffStat({ path: 'src/app.ts', additions: 0, deletions: 4 }))).toBe(true);
  });

  it('rejects a path under an excluded segment', () => {
    vi.mocked(hasExcludedRiskSegment).mockReturnValue(true);

    expect(isSemanticRiskEligible(createDiffStat({ path: 'docs/run.sh' }))).toBe(false);
    expect(hasExcludedRiskSegment).toHaveBeenCalledWith('docs/run.sh');
  });

  it.each(['README-run.sh', 'docs-x/Readme.md.ts', 'a/README.ts'])('rejects the readme-shaped file %s', (path) => {
    expect(isSemanticRiskEligible(createDiffStat({ path }))).toBe(false);
  });
});
