import { encodeOverrideRecord } from '#mode/domain/clone-override/encode-override-record/encode-override-record.ts';
import { serializeOverrideRecord } from '#mode/domain/clone-override/serialize-override-record/serialize-override-record.ts';
import { createOverrideRecordFixture } from '#testing/mocks/override-record.mock.ts';

vi.mock('#mode/domain/clone-override/serialize-override-record/serialize-override-record.ts');

describe('encodeOverrideRecord', () => {
  it('encodes the serialized record as UTF-8 with a trailing newline', () => {
    vi.mocked(serializeOverrideRecord).mockReturnValue('{"é":1}');
    const record = createOverrideRecordFixture();

    expect(new TextDecoder().decode(encodeOverrideRecord(record))).toBe('{"é":1}\n');
    expect(serializeOverrideRecord).toHaveBeenCalledWith(record);
  });
});
