import { createModified } from '#review-capture/domain/patch/patch.mock.ts';
import { renderFilePatch } from '#review-capture/domain/patch/render-file-patch/render-file-patch.ts';
import { renderPatch } from '#review-capture/domain/patch/render-patch/render-patch.ts';

vi.mock('#review-capture/domain/patch/render-file-patch/render-file-patch.ts');

describe('renderPatch', () => {
  it('concatenates the file patches in order', () => {
    vi.mocked(renderFilePatch).mockImplementation((change) => `<${change.path}>\n`);

    expect(renderPatch([createModified({ path: 'a' }), createModified({ path: 'b' })])).toBe('<a>\n<b>\n');
  });

  it('is empty without changes', () => {
    expect(renderPatch([])).toBe('');
  });
});
