import { hasUnsafeYamlLoad } from '#assessment/domain/dangerous-sink/has-unsafe-yaml-load/has-unsafe-yaml-load.ts';

describe('hasUnsafeYamlLoad', () => {
  it.each([
    ['yaml.load(payload)', true],
    ['yaml.load (payload)', true],
    ['yaml.load(payload, Loader=yaml.FullLoader)', true],
    ['yaml.load(payload, Loader=yaml.SafeLoader)', false],
    ['yaml.load(payload, Loader=SafeLoader)', false],
    ['yaml.load(payload, Loader=yaml.CSafeLoader)', false],
    ['yaml.load(open(path), Loader=yaml.SafeLoader)', false],
    ['yaml.load(open(path))', true],
    ['value = yaml.safe_load(payload)', false],
    ['no yaml here', false],
  ])('%j is unsafe: %s', (line, expected) => {
    expect(hasUnsafeYamlLoad(line)).toBe(expected);
  });

  it('keeps an unsafe call that sits beside a safe one', () => {
    expect(hasUnsafeYamlLoad('safe = yaml.load(a, Loader=yaml.SafeLoader); unsafe = yaml.load(payload)')).toBe(true);
  });

  it('does not let an unrelated SafeLoader on the same line protect an unsafe call', () => {
    expect(hasUnsafeYamlLoad('loader = yaml.SafeLoader; unsafe = yaml.load(payload)')).toBe(true);
  });

  it('accepts several calls that are all safe', () => {
    expect(
      hasUnsafeYamlLoad('a = yaml.load(x, Loader=yaml.SafeLoader); b = yaml.load(y, Loader=yaml.CSafeLoader)'),
    ).toBe(false);
  });

  it('treats an unbalanced unsafe call as unsafe evidence', () => {
    expect(hasUnsafeYamlLoad('yaml.load(payload')).toBe(true);
  });

  it('reads an unbalanced call up to the end of the line for its loader', () => {
    expect(hasUnsafeYamlLoad('yaml.load(payload, Loader=yaml.SafeLoader')).toBe(false);
  });
});
