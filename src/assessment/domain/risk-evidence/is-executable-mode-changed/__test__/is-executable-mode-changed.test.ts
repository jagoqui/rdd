import { isExecutableModeChanged } from '#assessment/domain/risk-evidence/is-executable-mode-changed/is-executable-mode-changed.ts';

describe('isExecutableModeChanged', () => {
  it.each([
    ['gaining the owner execute bit', 0o100644, 0o100755],
    ['losing every execute bit', 0o100755, 0o100644],
    ['gaining only the group execute bit', 0o100644, 0o100654],
    ['gaining only the other execute bit', 0o100644, 0o100645],
    ['adding an executable file', undefined, 0o100755],
    ['removing an executable file', 0o100755, undefined],
  ])('reports %s', (_name, oldMode, newMode) => {
    expect(isExecutableModeChanged(oldMode, newMode)).toBe(true);
  });

  it.each([
    ['an unchanged executable', 0o100755, 0o100755],
    ['an unchanged regular file', 0o100644, 0o100644],
    ['a permission change without execute bits', 0o100644, 0o100600],
    ['a different execute pattern kept identical', 0o100755, 0o100755],
    ['adding a regular file', undefined, 0o100644],
    ['removing a regular file', 0o100644, undefined],
    ['no file on either side', undefined, undefined],
  ])('ignores %s', (_name, oldMode, newMode) => {
    expect(isExecutableModeChanged(oldMode, newMode)).toBe(false);
  });
});
