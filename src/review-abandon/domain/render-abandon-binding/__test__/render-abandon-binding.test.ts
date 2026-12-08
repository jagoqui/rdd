import { createAbandonableAuthority } from '#review-abandon/domain/abandonable-authority/abandonable-authority.mock.ts';
import { renderAbandonBinding } from '#review-abandon/domain/render-abandon-binding/render-abandon-binding.ts';

const request = { reason: 'operator_disposition', actor: '  maintainer ' } as const;
const SNAPSHOT = `sha256:${'e'.repeat(64)}`;

describe('renderAbandonBinding', () => {
  it('renders the eight LF-joined lines of a record without captured work', () => {
    const authority = createAbandonableAuthority();

    expect(renderAbandonBinding(authority, request)).toBe(
      [
        'rdd.review-abandon-authorization/v2',
        `lineage=${authority.state.lineage}`,
        `revision=${authority.revision}`,
        `snapshot_identity=${authority.state.target.identity}`,
        'reason=operator_disposition',
        'captured_lens_results=',
        'findings_present=false',
        'actor=maintainer',
      ].join('\n'),
    );
  });

  it('binds the corrected snapshot, the lens names in role order and the presence of findings', () => {
    const authority = createAbandonableAuthority({
      status: 'approved',
      capture: {
        correction: { snapshot: SNAPSHOT },
        admittedRoles: [
          { role: 'refuter', order: 3, value: { findings: [] } },
          { role: 'lens', lens: 'risk', order: 2, value: { findings: [] } },
          { role: 'lens', lens: 'readability', order: 1, value: { findings: [{ id: 'f1' }] } },
          { role: 'lens', order: 0, value: {} },
        ],
      },
    });

    const lines = renderAbandonBinding(authority, request).split('\n');

    expect(lines).toHaveLength(8);
    expect(lines).toContain(`snapshot_identity=${SNAPSHOT}`);
    expect(lines).toContain('captured_lens_results=readability,risk');
    expect(lines).toContain('findings_present=true');
  });

  it('treats a non-array findings value as no findings', () => {
    const authority = createAbandonableAuthority({
      capture: { admittedRoles: [{ role: 'lens', lens: 'risk', order: 1, value: { findings: 'none' } }] },
    });

    expect(renderAbandonBinding(authority, request)).toContain('findings_present=false');
  });
});
