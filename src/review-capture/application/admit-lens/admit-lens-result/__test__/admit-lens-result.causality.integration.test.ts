import {
  admit,
  blocker,
  dispositionsOf,
  finding,
  lineIndex,
  output,
  rejection,
} from '#review-capture/application/admit-lens/admit-lens-result/__test__/admit-lens.fixtures.ts';
import { CAUSAL_DISPOSITION_KEY, PROOF_REFS_KEY } from '#review-capture/domain/lens-result/lens-result.constants.ts';

describe('admitLensResult causality', () => {
  const severe = (overrides: Record<string, unknown>) =>
    blocker({ [PROOF_REFS_KEY]: ['diff: internal/a.go:7'], ...overrides });

  it.each([
    [
      'introduced inside an added hunk',
      severe({ [CAUSAL_DISPOSITION_KEY]: 'introduced', location: 'internal/a.go:8' }),
      'introduced',
    ],
    [
      'worsened over a whole added hunk',
      severe({ [CAUSAL_DISPOSITION_KEY]: 'worsened', location: 'internal/a.go:7-9' }),
      'worsened',
    ],
    [
      'introduced on a one line hunk',
      severe({ [CAUSAL_DISPOSITION_KEY]: 'introduced', location: 'internal/a.go:20' }),
      'introduced',
    ],
    [
      'introduced outside every added hunk',
      severe({ [CAUSAL_DISPOSITION_KEY]: 'introduced', location: 'internal/a.go:12' }),
      'unknown',
    ],
    [
      'introduced straddling a hunk end',
      severe({ [CAUSAL_DISPOSITION_KEY]: 'introduced', location: 'internal/a.go:9-10' }),
      'unknown',
    ],
    [
      'introduced on a path without added lines',
      severe({ [CAUSAL_DISPOSITION_KEY]: 'introduced', location: 'internal/b.go:2' }),
      'unknown',
    ],
    [
      'behavior-activated inside the file',
      severe({ [CAUSAL_DISPOSITION_KEY]: 'behavior-activated', location: 'internal/b.go:2-5' }),
      'behavior-activated',
    ],
    [
      'behavior-activated past the last line',
      severe({ [CAUSAL_DISPOSITION_KEY]: 'behavior-activated', location: 'internal/b.go:5-6' }),
      'unknown',
    ],
    [
      'pre-existing code',
      severe({ [CAUSAL_DISPOSITION_KEY]: 'pre-existing', location: 'internal/a.go:12' }),
      'pre-existing',
    ],
    ['base-only code', severe({ [CAUSAL_DISPOSITION_KEY]: 'base-only', location: 'internal/a.go:12' }), 'base-only'],
    ['an explicit unknown', severe({ [CAUSAL_DISPOSITION_KEY]: 'unknown', location: 'internal/a.go:8' }), 'unknown'],
    [
      'a warning claiming causality outside a hunk',
      finding({ [CAUSAL_DISPOSITION_KEY]: 'introduced', location: 'internal/a.go:12' }),
      'introduced',
    ],
  ])('keeps or downgrades %s', (_name, claim, expected) => {
    expect(dispositionsOf(admit(output({ findings: [claim] })))).toEqual({ 'R3-001': expected });
  });
});

describe('admitLensResult causality downgrades', () => {
  const severe = (overrides: Record<string, unknown>) =>
    blocker({ [PROOF_REFS_KEY]: ['diff: internal/a.go:7'], ...overrides });

  it('downgrades one unverified claim among verified ones and admits the artifact', () => {
    const decision = admit(
      output({
        findings: [
          severe({ id: 'R3-001', location: 'internal/a.go:7' }),
          severe({ id: 'R3-002', location: 'internal/b.go:1' }),
        ],
      }),
    );

    expect(dispositionsOf(decision)).toEqual({ 'R3-001': 'introduced', 'R3-002': 'unknown' });
  });

  it('admits with every claim downgraded and the hash bound to the downgraded content', () => {
    const claims = [
      severe({ id: 'R3-001', location: 'internal/b.go:1' }),
      severe({ id: 'R3-002', location: 'internal/b.go:2' }),
    ];
    const downgraded = admit(output({ findings: claims }));
    const claimed = admit(output({ findings: claims }), {
      changedLines: { ...lineIndex(), addedLines: () => [{ start: 1, end: 9 }] },
    });

    expect(dispositionsOf(downgraded)).toEqual({ 'R3-001': 'unknown', 'R3-002': 'unknown' });
    expect(
      downgraded.kind === 'admitted' &&
        claimed.kind === 'admitted' &&
        downgraded.role.resultHash !== claimed.role.resultHash,
    ).toBe(true);
  });

  it('refuses to downgrade on a degraded changed line derivation', () => {
    const decision = admit(output({ findings: [severe({ location: 'internal/b.go:1' })] }), {
      changedLines: lineIndex(['internal/b.go']),
    });

    expect(rejection(decision)).toEqual({
      reason: 'malformed',
      detail: 'candidate_causality_evidence_degraded: R3-001',
    });
  });

  it('still admits a supported claim on a path flagged degraded', () => {
    const decision = admit(output({ findings: [severe({ location: 'internal/a.go:7' })] }), {
      changedLines: lineIndex(['internal/a.go']),
    });

    expect(dispositionsOf(decision)).toEqual({ 'R3-001': 'introduced' });
  });
});
