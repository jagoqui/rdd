import { isPassiveContent } from '#assessment/domain/passive-content/is-passive-content/is-passive-content.ts';
import { isPassiveDocumentContent } from '#assessment/domain/passive-content/is-passive-document-content/is-passive-document-content.ts';

vi.mock('#assessment/domain/passive-content/is-passive-document-content/is-passive-document-content.ts');

const OLD = Uint8Array.of(1);
const NEW = Uint8Array.of(2);
const PATH = 'docs/guide.md';

describe('isPassiveContent', () => {
  beforeEach(() => {
    vi.mocked(isPassiveDocumentContent).mockReturnValue(true);
  });

  it('proves a change when both sides are passive', () => {
    expect(isPassiveContent({ path: PATH, oldContent: OLD, newContent: NEW })).toBe(true);
    expect(isPassiveDocumentContent).toHaveBeenCalledWith(PATH, OLD);
    expect(isPassiveDocumentContent).toHaveBeenCalledWith(PATH, NEW);
  });

  it.each([
    ['an added file', undefined, NEW, NEW],
    ['a deleted file', OLD, undefined, OLD],
  ])('checks only the side that exists for %s', (_, oldContent, newContent, present) => {
    expect(isPassiveContent({ path: PATH, oldContent, newContent })).toBe(true);
    expect(isPassiveDocumentContent).toHaveBeenCalledOnce();
    expect(isPassiveDocumentContent).toHaveBeenCalledWith(PATH, present);
  });

  it.each([
    ['old', OLD],
    ['new', NEW],
  ])('refuses when the %s side is not passive', (_, rejected) => {
    vi.mocked(isPassiveDocumentContent).mockImplementation((_path, content) => content !== rejected);

    expect(isPassiveContent({ path: PATH, oldContent: OLD, newContent: NEW })).toBe(false);
  });

  it('proves nothing when neither side has a file', () => {
    expect(isPassiveContent({ path: PATH, oldContent: undefined, newContent: undefined })).toBe(false);
    expect(isPassiveDocumentContent).not.toHaveBeenCalled();
  });
});
