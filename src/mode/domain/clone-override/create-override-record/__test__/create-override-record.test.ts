import { createOverrideRecord } from '#mode/domain/clone-override/create-override-record/create-override-record.ts';
import { overrideDigest } from '#mode/domain/clone-override/override-digest/override-digest.ts';
import { REVISION_A, REVISION_B } from '#testing/mocks/override-record.mock.ts';

vi.mock('#mode/domain/clone-override/override-digest/override-digest.ts');

const RECORDED_AT = new Date('2026-12-06T10:20:30.456Z');

describe('createOverrideRecord', () => {
  it('stamps the record with the recording time and its own revision', () => {
    vi.mocked(overrideDigest).mockReturnValue(REVISION_A);

    const record = createOverrideRecord({ generation: 3, previousRevision: REVISION_B, mode: 'off' }, RECORDED_AT);

    expect(record).toEqual({
      generation: 3,
      previousRevision: REVISION_B,
      mode: 'off',
      recordedAt: '2026-12-06T10:20:30.456Z',
      revision: REVISION_A,
    });
    expect(overrideDigest).toHaveBeenCalledWith({
      generation: 3,
      previousRevision: REVISION_B,
      mode: 'off',
      recordedAt: '2026-12-06T10:20:30.456Z',
    });
  });
});
