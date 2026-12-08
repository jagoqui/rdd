import { formatRenameName } from '#review-capture/domain/patch/format-rename-name/format-rename-name.ts';
import { createFileDiff, createModified, createRenamed } from '#review-capture/domain/patch/patch.mock.ts';
import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';
import { renderNumstat } from '#review-capture/domain/patch/render-numstat/render-numstat.ts';

vi.mock('#review-capture/domain/patch/quote-path/quote-path.ts');
vi.mock('#review-capture/domain/patch/format-rename-name/format-rename-name.ts');

describe('renderNumstat', () => {
  beforeEach(() => {
    vi.mocked(quotePath).mockImplementation((path) => path);
    vi.mocked(formatRenameName).mockReturnValue('{before => after}');
  });

  it('writes additions, deletions and the path', () => {
    expect(renderNumstat([createModified({ path: 'a', diff: createFileDiff({ additions: 3, deletions: 1 }) })])).toBe(
      '3\t1\ta\n',
    );
  });

  it('writes dashes for a binary file', () => {
    expect(renderNumstat([createModified({ path: 'a', diff: createFileDiff({ binary: true }) })])).toBe('-\t-\ta\n');
  });

  it('writes the compact rename name', () => {
    expect(renderNumstat([createRenamed({ diff: createFileDiff({ additions: 1 }) })])).toBe(
      '1\t0\t{before => after}\n',
    );
    expect(formatRenameName).toHaveBeenCalledWith('src/before.ts', 'src/after.ts');
  });

  it('quotes paths', () => {
    vi.mocked(quotePath).mockImplementation((path) => `"${path}"`);

    expect(renderNumstat([createModified({ path: 'x' })])).toBe('0\t0\t"x"\n');
  });

  it('is empty without changes', () => {
    expect(renderNumstat([])).toBe('');
  });
});
