import { isPassiveContentCandidate } from '#assessment/domain/passive-content/is-passive-content-candidate/is-passive-content-candidate.ts';
import { isPassiveContentCandidatePath } from '#assessment/domain/passive-content/is-passive-content-candidate-path/is-passive-content-candidate-path.ts';
import { isRegularNonExecutableGitMode } from '#assessment/domain/passive-content/is-regular-non-executable-git-mode/is-regular-non-executable-git-mode.ts';

vi.mock('#assessment/domain/passive-content/is-passive-content-candidate-path/is-passive-content-candidate-path.ts');
vi.mock('#assessment/domain/passive-content/is-regular-non-executable-git-mode/is-regular-non-executable-git-mode.ts');

const OLD_MODE = 0o100644;
const NEW_MODE = 0o100755;

describe('isPassiveContentCandidate', () => {
  beforeEach(() => {
    vi.mocked(isPassiveContentCandidatePath).mockReturnValue(true);
    vi.mocked(isRegularNonExecutableGitMode).mockReturnValue(true);
  });

  it('nominates a nominated path whose two sides are regular', () => {
    expect(isPassiveContentCandidate({ path: 'docs/guide.md', oldMode: OLD_MODE, newMode: undefined })).toBe(true);
    expect(isPassiveContentCandidatePath).toHaveBeenCalledWith('docs/guide.md');
    expect(isRegularNonExecutableGitMode).toHaveBeenCalledWith(OLD_MODE);
    expect(isRegularNonExecutableGitMode).toHaveBeenCalledWith(undefined);
  });

  it('does not nominate a path that is not nominated', () => {
    vi.mocked(isPassiveContentCandidatePath).mockReturnValue(false);

    expect(isPassiveContentCandidate({ path: 'src/app.ts', oldMode: undefined, newMode: OLD_MODE })).toBe(false);
  });

  it.each([
    ['old', OLD_MODE],
    ['new', NEW_MODE],
  ])('does not nominate when the %s side is not regular', (_, rejected) => {
    vi.mocked(isRegularNonExecutableGitMode).mockImplementation((mode) => mode !== rejected);

    expect(isPassiveContentCandidate({ path: 'docs/guide.md', oldMode: OLD_MODE, newMode: NEW_MODE })).toBe(false);
  });
});
