import { createDiffStat } from '#assessment/domain/risk-evidence/__test__/diff-stat.fixture.ts';
import { fallbackRiskReason } from '#assessment/domain/risk-evidence/fallback-risk-reason/fallback-risk-reason.ts';
import { isConfigurationReviewPath } from '#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts';
import { isEmptyContentStat } from '#assessment/domain/risk-evidence/is-empty-content-stat/is-empty-content-stat.ts';

vi.mock('#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts');
vi.mock('#assessment/domain/risk-evidence/is-empty-content-stat/is-empty-content-stat.ts');

const passiveByExtension = (path: string): boolean => path.endsWith('.md');
const everythingPassive = (): boolean => true;

beforeEach(() => {
  vi.mocked(isConfigurationReviewPath).mockImplementation((path) => path.endsWith('.json'));
  vi.mocked(isEmptyContentStat).mockReturnValue(false);
});

describe('fallbackRiskReason passive outcomes', () => {
  it('names a configuration change by its path', () => {
    const stats = [createDiffStat({ path: 'config/app.json' })];

    expect(fallbackRiskReason({ stats, contradictedPaths: new Set(), isPassiveCandidate: everythingPassive })).toEqual({
      code: 'configuration_change',
      path: 'config/app.json',
    });
  });

  it('reports non_executable_only when every stat is passive and unchallenged', () => {
    const stats = [createDiffStat({ path: 'docs/a.md' }), createDiffStat({ path: 'docs/b.md' })];

    expect(fallbackRiskReason({ stats, contradictedPaths: new Set(), isPassiveCandidate: everythingPassive })).toEqual({
      code: 'non_executable_only',
    });
  });

  it('reports non_executable_only for no stats at all', () => {
    expect(
      fallbackRiskReason({ stats: [], contradictedPaths: new Set(), isPassiveCandidate: everythingPassive }),
    ).toEqual({ code: 'non_executable_only' });
  });
});

describe('fallbackRiskReason active outcomes', () => {
  it('reports an executable change for a candidate that is not passive', () => {
    const stats = [createDiffStat({ path: 'docs/a.md' }), createDiffStat({ path: 'view.go' })];

    expect(
      fallbackRiskReason({
        stats,
        contradictedPaths: new Set(),
        isPassiveCandidate: (stat) => passiveByExtension(stat.path),
      }),
    ).toEqual({ code: 'executable_change', path: 'view.go' });
  });

  it('reports an executable change when the content contradicted a passive extension', () => {
    const stats = [createDiffStat({ path: 'notes.md' })];

    expect(
      fallbackRiskReason({ stats, contradictedPaths: new Set(['notes.md']), isPassiveCandidate: everythingPassive }),
    ).toEqual({ code: 'executable_change', path: 'notes.md' });
  });

  it('reports empty content instead of an executable change for a zero-byte file', () => {
    vi.mocked(isEmptyContentStat).mockReturnValue(true);
    const stats = [createDiffStat({ path: 'EMPTY', additions: 0 })];

    expect(fallbackRiskReason({ stats, contradictedPaths: new Set(), isPassiveCandidate: () => false })).toEqual({
      code: 'empty_content',
      path: 'EMPTY',
    });
    expect(isEmptyContentStat).toHaveBeenCalledWith(stats[0]);
  });

  it('keeps the empty-content reason away from passive stats', () => {
    vi.mocked(isEmptyContentStat).mockReturnValue(true);
    const stats = [createDiffStat({ path: 'notes.md', additions: 0 })];

    expect(fallbackRiskReason({ stats, contradictedPaths: new Set(), isPassiveCandidate: everythingPassive })).toEqual({
      code: 'non_executable_only',
    });
  });

  it('skips generated stats entirely', () => {
    const stats = [
      createDiffStat({ path: 'golden/app.json', generated: true }),
      createDiffStat({ path: 'view.go', generated: true }),
    ];

    expect(fallbackRiskReason({ stats, contradictedPaths: new Set(), isPassiveCandidate: () => false })).toEqual({
      code: 'non_executable_only',
    });
  });

  it('answers with the first stat in order, and configuration wins over a contradiction', () => {
    const stats = [createDiffStat({ path: 'view.go' }), createDiffStat({ path: 'app.json' })];

    expect(
      fallbackRiskReason({ stats, contradictedPaths: new Set(['app.json']), isPassiveCandidate: () => false }),
    ).toEqual({ code: 'executable_change', path: 'view.go' });
    expect(
      fallbackRiskReason({
        stats: [stats[1] ?? createDiffStat(), stats[0] ?? createDiffStat()],
        contradictedPaths: new Set(['app.json']),
        isPassiveCandidate: () => false,
      }),
    ).toEqual({ code: 'configuration_change', path: 'app.json' });
  });
});
