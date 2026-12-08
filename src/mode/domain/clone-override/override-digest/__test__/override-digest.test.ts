import { createHash } from 'node:crypto';

import { overrideDigest } from '#mode/domain/clone-override/override-digest/override-digest.ts';
import { serializeOverrideRecord } from '#mode/domain/clone-override/serialize-override-record/serialize-override-record.ts';
import { createOverrideRecordFixture } from '#testing/mocks/override-record.mock.ts';

vi.mock('#mode/domain/clone-override/serialize-override-record/serialize-override-record.ts');

describe('overrideDigest', () => {
  it('hashes the record without its revision under the override digest domain', () => {
    vi.mocked(serializeOverrideRecord).mockReturnValue('{"record":1}');
    const { revision: _, ...unsigned } = createOverrideRecordFixture();
    const expected = createHash('sha256').update('rdd.rdd-mode-override-digest/v1\0{"record":1}').digest('hex');

    expect(overrideDigest(unsigned)).toBe(`sha256:${expected}`);
    expect(serializeOverrideRecord).toHaveBeenCalledWith({ ...unsigned, revision: '' });
  });
});
