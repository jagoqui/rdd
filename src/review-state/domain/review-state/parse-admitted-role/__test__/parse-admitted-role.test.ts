import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseAdmittedRole } from '#review-state/domain/review-state/parse-admitted-role/parse-admitted-role.ts';

vi.mock('#review-state/domain/review-state/is-record/is-record.ts');

const lens = {
  role: 'lens',
  lens: 'risk',
  order: 0,
  subjectHash: 'sha256:subject',
  artifactDigest: 'sha256:artifact',
  resultHash: 'sha256:result',
  value: { findings: [] },
};

describe('parseAdmittedRole', () => {
  beforeEach(() => {
    vi.mocked(isRecord).mockImplementation(
      (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
    );
  });

  it('parses a lens result and drops unknown fields', () => {
    expect(parseAdmittedRole({ ...lens, extra: true })).toEqual(lens);
  });

  it.each(['refuter', 'validator'])('parses a %s result without a lens', (role) => {
    const { lens: _lens, ...withoutLens } = lens;

    expect(parseAdmittedRole({ ...withoutLens, role })).toEqual({ ...withoutLens, role });
  });

  it('keeps a valid lens on a role that is not a lens', () => {
    expect(parseAdmittedRole({ ...lens, role: 'validator' })).toEqual({ ...lens, role: 'validator' });
  });

  it.each([
    ['not an object', 'text'],
    ['an unknown role', { ...lens, role: 'judge' }],
    ['a lens role without a lens', { ...lens, lens: undefined }],
    ['an unknown lens', { ...lens, lens: 'speed' }],
    ['a refuter role with an unknown lens', { ...lens, role: 'refuter', lens: 'speed' }],
    ['a fractional order', { ...lens, order: 0.5 }],
    ['a negative order', { ...lens, order: -1 }],
    ['a missing subject hash', { ...lens, subjectHash: undefined }],
    ['an empty artifact digest', { ...lens, artifactDigest: '' }],
    ['a non-text result hash', { ...lens, resultHash: 7 }],
    ['a value that is not an object', { ...lens, value: [] }],
  ])('rejects %s', (_label, value) => {
    expect(parseAdmittedRole(value)).toBeUndefined();
  });
});
