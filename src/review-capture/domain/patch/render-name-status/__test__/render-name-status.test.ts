import { createAdded, createDeleted, createModified, createRenamed } from '#review-capture/domain/patch/patch.mock.ts';
import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';
import { renderNameStatus } from '#review-capture/domain/patch/render-name-status/render-name-status.ts';

vi.mock('#review-capture/domain/patch/quote-path/quote-path.ts');

describe('renderNameStatus', () => {
  beforeEach(() => {
    vi.mocked(quotePath).mockImplementation((path) => path);
  });

  it('writes one status letter and path per line', () => {
    expect(
      renderNameStatus([createAdded({ path: 'a' }), createModified({ path: 'b' }), createDeleted({ path: 'c' })]),
    ).toBe('A\ta\nM\tb\nD\tc\n');
  });

  it('writes a rename with its zero-padded score and both paths', () => {
    expect(renderNameStatus([createRenamed({ similarity: 90 }), createRenamed({ similarity: 100 })])).toBe(
      'R090\tsrc/before.ts\tsrc/after.ts\nR100\tsrc/before.ts\tsrc/after.ts\n',
    );
  });

  it('quotes paths', () => {
    vi.mocked(quotePath).mockImplementation((path) => `"${path}"`);

    expect(renderNameStatus([createModified({ path: 'x' })])).toBe('M\t"x"\n');
  });

  it('is empty without changes', () => {
    expect(renderNameStatus([])).toBe('');
  });
});
