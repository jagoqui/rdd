import { hasExcludedRiskSegment } from '#assessment/domain/risk-evidence/has-excluded-risk-segment/has-excluded-risk-segment.ts';
import { isConfigurationReviewPath } from '#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts';
import { isContentScanEligiblePath } from '#assessment/domain/risk-evidence/is-content-scan-eligible-path/is-content-scan-eligible-path.ts';

vi.mock('#assessment/domain/risk-evidence/has-excluded-risk-segment/has-excluded-risk-segment.ts');
vi.mock('#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts');

describe('isContentScanEligiblePath', () => {
  beforeEach(() => {
    vi.mocked(hasExcludedRiskSegment).mockReturnValue(false);
    vi.mocked(isConfigurationReviewPath).mockReturnValue(false);
  });

  it.each(['tools/run.py', 'src/app.TS', 'tools/run.sh', 'requirements-dev.txt', 'notes/a.TXT'])(
    'reads the bytes of %s',
    (path) => {
      expect(isContentScanEligiblePath(path)).toBe(true);
    },
  );

  it('reads the bytes of a configuration path', () => {
    vi.mocked(isConfigurationReviewPath).mockReturnValue(true);

    expect(isContentScanEligiblePath('Dockerfile')).toBe(true);
    expect(isConfigurationReviewPath).toHaveBeenCalledWith('Dockerfile');
  });

  it.each(['docs/spawning.md', 'tools/run', 'a/b.mdx', 'a/b.png'])('does not read the bytes of %s', (path) => {
    expect(isContentScanEligiblePath(path)).toBe(false);
  });

  it('does not read the bytes of a path under an excluded segment', () => {
    vi.mocked(hasExcludedRiskSegment).mockReturnValue(true);

    expect(isContentScanEligiblePath('fixtures/runner.py')).toBe(false);
    expect(hasExcludedRiskSegment).toHaveBeenCalledWith('fixtures/runner.py');
  });
});
