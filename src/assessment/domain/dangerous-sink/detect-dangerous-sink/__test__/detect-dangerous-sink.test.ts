import { detectDangerousSink } from '#assessment/domain/dangerous-sink/detect-dangerous-sink/detect-dangerous-sink.ts';
import { hasUnsafeYamlLoad } from '#assessment/domain/dangerous-sink/has-unsafe-yaml-load/has-unsafe-yaml-load.ts';
import { isCommentOnlySourceLine } from '#assessment/domain/dangerous-sink/is-comment-only-source-line/is-comment-only-source-line.ts';
import { readFileExtension } from '#assessment/domain/dangerous-sink/read-file-extension/read-file-extension.ts';

vi.mock('#assessment/domain/dangerous-sink/read-file-extension/read-file-extension.ts');
vi.mock('#assessment/domain/dangerous-sink/is-comment-only-source-line/is-comment-only-source-line.ts');
vi.mock('#assessment/domain/dangerous-sink/has-unsafe-yaml-load/has-unsafe-yaml-load.ts');

const PATH = 'src/load.py';
const REASON = { code: 'dangerous_sink', signal: 'dangerous_sink', path: PATH };

beforeEach(() => {
  vi.mocked(readFileExtension).mockReturnValue('.py');
  vi.mocked(isCommentOnlySourceLine).mockReturnValue(false);
  vi.mocked(hasUnsafeYamlLoad).mockReturnValue(false);
});

describe('detectDangerousSink', () => {
  it('reports the path when an added line matches an entry of its extension', () => {
    expect(detectDangerousSink(PATH, ['value = pickle.loads(payload)'])).toEqual(REASON);
    expect(readFileExtension).toHaveBeenCalledWith(PATH);
  });

  it('finds the sink on a later line after lines that carry none', () => {
    expect(detectDangerousSink(PATH, ['value = 1', 'value = pickle.loads(payload)'])).toEqual(REASON);
  });

  it('is undefined when no added line matches, or there are no added lines', () => {
    expect(detectDangerousSink(PATH, ['value = json.loads(payload)'])).toBeUndefined();
    expect(detectDangerousSink(PATH, [])).toBeUndefined();
  });

  it('gates every entry by the exact extension of the path', () => {
    vi.mocked(readFileExtension).mockReturnValue('.go');

    expect(detectDangerousSink('src/load.go', ['value = pickle.loads(payload)'])).toBeUndefined();
  });

  it('does not treat a longer extension as a match of a shorter one', () => {
    vi.mocked(readFileExtension).mockReturnValue('.pyc');

    expect(detectDangerousSink('src/load.pyc', ['value = pickle.loads(payload)'])).toBeUndefined();
  });

  it('compares the extension without regard to case', () => {
    vi.mocked(readFileExtension).mockReturnValue('.PY');

    expect(detectDangerousSink('src/LOAD.PY', ['value = pickle.loads(payload)'])).toEqual({
      ...REASON,
      path: 'src/LOAD.PY',
    });
  });

  it('skips a comment-only line, asking about that path and line', () => {
    vi.mocked(isCommentOnlySourceLine).mockReturnValue(true);

    expect(detectDangerousSink(PATH, ['# pickle.loads(payload)'])).toBeUndefined();
    expect(isCommentOnlySourceLine).toHaveBeenCalledWith(PATH, '# pickle.loads(payload)');
  });

  it('keeps scanning after a comment-only line', () => {
    vi.mocked(isCommentOnlySourceLine).mockImplementation((_path, line) => line.startsWith('#'));

    expect(detectDangerousSink(PATH, ['# pickle.loads(a)', 'value = pickle.loads(b)'])).toEqual(REASON);
  });

  it('flags yaml.unsafe_load without asking the load analysis', () => {
    expect(detectDangerousSink(PATH, ['value = yaml.unsafe_load(payload)'])).toEqual(REASON);
    expect(hasUnsafeYamlLoad).not.toHaveBeenCalled();
  });

  it('flags yaml.load only when the load analysis finds it unsafe', () => {
    vi.mocked(hasUnsafeYamlLoad).mockReturnValue(true);

    expect(detectDangerousSink(PATH, ['value = yaml.load(payload)'])).toEqual(REASON);
    expect(hasUnsafeYamlLoad).toHaveBeenCalledWith('value = yaml.load(payload)');
  });

  it('does not flag yaml.load that the load analysis finds safe', () => {
    expect(detectDangerousSink(PATH, ['value = yaml.load(payload, Loader=yaml.SafeLoader)'])).toBeUndefined();
  });

  it('still flags another sink on a line whose yaml.load is safe', () => {
    expect(detectDangerousSink(PATH, ['yaml.load(a, Loader=yaml.SafeLoader); value = pickle.loads(b)'])).toEqual(
      REASON,
    );
  });
});
