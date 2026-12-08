import { extensionOf } from '#assessment/domain/passive-content/extension-of/extension-of.ts';
import { hasInterpreterDirective } from '#assessment/domain/passive-content/has-interpreter-directive/has-interpreter-directive.ts';
import { hasPassiveImageSignature } from '#assessment/domain/passive-content/has-passive-image-signature/has-passive-image-signature.ts';
import { isPassiveDocumentContent } from '#assessment/domain/passive-content/is-passive-document-content/is-passive-document-content.ts';
import { isPassiveImageExtension } from '#assessment/domain/passive-content/is-passive-image-extension/is-passive-image-extension.ts';
import { isStaticMdxDocument } from '#assessment/domain/passive-content/is-static-mdx-document/is-static-mdx-document.ts';
import { isValidUtf8 } from '#assessment/domain/passive-content/is-valid-utf8/is-valid-utf8.ts';

vi.mock('#assessment/domain/passive-content/extension-of/extension-of.ts');
vi.mock('#assessment/domain/passive-content/has-interpreter-directive/has-interpreter-directive.ts');
vi.mock('#assessment/domain/passive-content/has-passive-image-signature/has-passive-image-signature.ts');
vi.mock('#assessment/domain/passive-content/is-passive-image-extension/is-passive-image-extension.ts');
vi.mock('#assessment/domain/passive-content/is-static-mdx-document/is-static-mdx-document.ts');
vi.mock('#assessment/domain/passive-content/is-valid-utf8/is-valid-utf8.ts');

const TEXT = Uint8Array.of(0x61, 0x0a);
const WITH_NUL = Uint8Array.of(0x61, 0x00, 0x62);

describe('isPassiveDocumentContent', () => {
  beforeEach(() => {
    vi.mocked(isPassiveImageExtension).mockReturnValue(false);
    vi.mocked(isValidUtf8).mockReturnValue(true);
    vi.mocked(hasInterpreterDirective).mockReturnValue(false);
    vi.mocked(extensionOf).mockReturnValue('.md');
    vi.mocked(isStaticMdxDocument).mockReturnValue(false);
  });

  it.each([true, false])('decides an image by its signature alone when the signature is %s', (signature) => {
    vi.mocked(isPassiveImageExtension).mockReturnValue(true);
    vi.mocked(hasPassiveImageSignature).mockReturnValue(signature);

    expect(isPassiveDocumentContent('assets/logo.png', WITH_NUL)).toBe(signature);
    expect(hasPassiveImageSignature).toHaveBeenCalledWith(WITH_NUL);
    expect(isValidUtf8).not.toHaveBeenCalled();
  });

  it('accepts decodable text without a directive', () => {
    expect(isPassiveDocumentContent('docs/guide.md', TEXT)).toBe(true);
    expect(isValidUtf8).toHaveBeenCalledWith(TEXT);
    expect(hasInterpreterDirective).toHaveBeenCalledWith(TEXT);
    expect(isStaticMdxDocument).not.toHaveBeenCalled();
  });

  it('refuses content with a NUL byte', () => {
    expect(isPassiveDocumentContent('docs/guide.md', WITH_NUL)).toBe(false);
  });

  it('refuses content that is not valid UTF-8', () => {
    vi.mocked(isValidUtf8).mockReturnValue(false);

    expect(isPassiveDocumentContent('docs/guide.md', TEXT)).toBe(false);
  });

  it('refuses content that opens with an interpreter directive', () => {
    vi.mocked(hasInterpreterDirective).mockReturnValue(true);

    expect(isPassiveDocumentContent('docs/guide.md', TEXT)).toBe(false);
  });

  it.each([true, false])('leaves MDX to the static check, which answers %s', (isStatic) => {
    vi.mocked(extensionOf).mockReturnValue('.mdx');
    vi.mocked(isStaticMdxDocument).mockReturnValue(isStatic);

    expect(isPassiveDocumentContent('book/chapter.mdx', TEXT)).toBe(isStatic);
    expect(isStaticMdxDocument).toHaveBeenCalledWith(TEXT);
  });
});
