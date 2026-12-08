import { createRefuterRequest, REQUEST_HASH } from '#review-capture/domain/refuter/__test__/refuter.fixture.ts';
import {
  AUTHORITY_REVISION_KEY,
  FINDING_ID_KEY,
  REQUEST_HASH_KEY,
} from '#review-capture/domain/refuter/refuter.constants.ts';
import { renderRefuterInput } from '#review-capture/domain/refuter/render-refuter-input/render-refuter-input.ts';
import { LINEAGE_ID_KEY, TARGET_IDENTITY_KEY } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

describe('renderRefuterInput', () => {
  it('renders the request as one canonical JSON line with the claims under their finding ids', () => {
    const input = renderRefuterInput(createRefuterRequest());

    expect(input).not.toContain('\n');
    expect(JSON.parse(input)).toEqual({
      schema: 'rdd.review-refuter-request/v1',
      [REQUEST_HASH_KEY]: REQUEST_HASH,
      [LINEAGE_ID_KEY]: 'review-0123456789abcdef',
      [AUTHORITY_REVISION_KEY]: `sha256:${'b'.repeat(64)}`,
      [TARGET_IDENTITY_KEY]: `sha256:${'c'.repeat(64)}`,
      claims: [
        { [FINDING_ID_KEY]: 'R3-001', proof: 'src/a.ts:3 reads the stale value', claim: 'the value is stale' },
        { [FINDING_ID_KEY]: 'R3-002', proof: 'src/b.ts:9 skips the guard', claim: 'the guard is skipped' },
      ],
    });
  });
});
