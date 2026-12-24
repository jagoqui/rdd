import { parseRecoverRequest } from '#review-recover/domain/recover-request/parse-recover-request/parse-recover-request.ts';
import type { RawRecoverRequest } from '#review-recover/domain/recover-request/recover-request.model.ts';

const revision = `sha256:${'a'.repeat(64)}`;
const full: RawRecoverRequest = {
  predecessorLineage: 'pred',
  successorLineage: 'succ',
  disposition: 'escalated',
  expectedPredecessorRevision: revision,
  actor: ' maintainer ',
  reason: ' target moved ',
  maintainerAuthorization: 'signed',
};

describe('parseRecoverRequest', () => {
  it('reads a preflight from the three names alone', () => {
    expect(
      parseRecoverRequest({
        predecessorLineage: 'pred',
        successorLineage: 'succ',
        disposition: 'invalidated',
        preflight: 'true',
      }),
    ).toEqual({
      kind: 'valid',
      request: { mode: 'preflight', predecessorLineage: 'pred', successorLineage: 'succ', disposition: 'invalidated' },
    });
  });

  it('reads an execution, trimming the actor and the reason and keeping the signed text verbatim', () => {
    expect(parseRecoverRequest(full)).toEqual({
      kind: 'valid',
      request: {
        mode: 'execute',
        predecessorLineage: 'pred',
        successorLineage: 'succ',
        disposition: 'escalated',
        expectedPredecessorRevision: revision,
        actor: 'maintainer',
        reason: 'target moved',
        maintainerAuthorization: 'signed',
      },
    });
  });

  it.each([
    ['a missing predecessor', { predecessorLineage: undefined }, 'predecessor-lineage'],
    ['a malformed predecessor', { predecessorLineage: 'Not A Lineage' }, 'predecessor-lineage'],
    ['an over-long predecessor', { predecessorLineage: 'a'.repeat(129) }, 'predecessor-lineage'],
    ['a missing successor', { successorLineage: undefined }, 'successor-lineage'],
    ['a malformed successor', { successorLineage: 'bad id' }, 'successor-lineage'],
    ['a successor equal to the predecessor', { successorLineage: 'pred' }, 'successor-lineage'],
    ['an unknown disposition', { disposition: 'forgotten' }, 'disposition'],
    ['a missing disposition', { disposition: undefined }, 'disposition'],
    ['a missing revision', { expectedPredecessorRevision: undefined }, 'expected-predecessor-revision'],
    ['a malformed revision', { expectedPredecessorRevision: 'sha256:abc' }, 'expected-predecessor-revision'],
    ['a missing actor', { actor: undefined }, 'actor'],
    ['a multi-line actor', { actor: 'a\nb' }, 'actor'],
    ['a blank reason', { reason: '   ' }, 'reason'],
    ['an over-long reason', { reason: 'r'.repeat(257) }, 'reason'],
    ['a missing authorization', { maintainerAuthorization: undefined }, 'maintainer-authorization'],
    ['an empty authorization', { maintainerAuthorization: '' }, 'maintainer-authorization'],
    ['an oversized authorization', { maintainerAuthorization: 'x'.repeat(2049) }, 'maintainer-authorization'],
  ])('rejects %s', (_label, override, field) => {
    expect(parseRecoverRequest({ ...full, ...override })).toEqual({ kind: 'invalid', field });
  });

  it('does not ask a preflight for the execution fields', () => {
    expect(
      parseRecoverRequest({
        predecessorLineage: 'pred',
        successorLineage: 'succ',
        disposition: 'scope_changed',
        preflight: 'true',
      }),
    ).toMatchObject({ kind: 'valid' });
  });
});
