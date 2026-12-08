import { findContradictedPaths } from '#assessment/application/assess-candidate/find-contradicted-paths/find-contradicted-paths.ts';
import { createCandidateChange } from '#testing/mocks/candidate-change.mock.ts';

const everythingIsCandidate = () => true;

describe('findContradictedPaths', () => {
  it('returns the candidate paths whose bytes are not passive', async () => {
    const changes = [
      createCandidateChange({ path: 'docs/ok.md', newText: '# fine\n' }),
      createCandidateChange({ path: 'docs/script.md', newText: '#!/bin/sh\necho hi\n' }),
      createCandidateChange({ path: 'docs/nul.md', newText: 'a\u0000b\n' }),
    ];

    await expect(findContradictedPaths(changes, everythingIsCandidate)).resolves.toEqual(
      new Set(['docs/script.md', 'docs/nul.md']),
    );
  });

  it('never reads a change that is not a passive candidate', async () => {
    const change = createCandidateChange({ path: 'src/a.ts', newText: '#!/bin/sh\n' });
    const readNew = vi.spyOn(change, 'readNew');

    await expect(findContradictedPaths([change], () => false)).resolves.toEqual(new Set());
    expect(readNew).not.toHaveBeenCalled();
  });
});
