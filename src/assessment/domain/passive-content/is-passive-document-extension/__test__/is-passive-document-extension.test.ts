import { extensionOf } from '#assessment/domain/passive-content/extension-of/extension-of.ts';
import { isOperationalMarkdownPath } from '#assessment/domain/passive-content/is-operational-markdown-path/is-operational-markdown-path.ts';
import { isPassiveDocumentExtension } from '#assessment/domain/passive-content/is-passive-document-extension/is-passive-document-extension.ts';
import { isPassiveImageExtension } from '#assessment/domain/passive-content/is-passive-image-extension/is-passive-image-extension.ts';

vi.mock('#assessment/domain/passive-content/extension-of/extension-of.ts');
vi.mock('#assessment/domain/passive-content/is-operational-markdown-path/is-operational-markdown-path.ts');
vi.mock('#assessment/domain/passive-content/is-passive-image-extension/is-passive-image-extension.ts');

describe('isPassiveDocumentExtension', () => {
  beforeEach(() => {
    vi.mocked(isOperationalMarkdownPath).mockReturnValue(false);
    vi.mocked(isPassiveImageExtension).mockReturnValue(false);
  });

  it('nominates ordinary markdown', () => {
    vi.mocked(extensionOf).mockReturnValue('.md');

    expect(isPassiveDocumentExtension('docs/guide.md')).toBe(true);
    expect(isOperationalMarkdownPath).toHaveBeenCalledWith('docs/guide.md');
  });

  it('withdraws operational markdown', () => {
    vi.mocked(extensionOf).mockReturnValue('.md');
    vi.mocked(isOperationalMarkdownPath).mockReturnValue(true);

    expect(isPassiveDocumentExtension('AGENTS.md')).toBe(false);
  });

  it.each(['.mdx', '.rst', '.adoc'])('nominates the text document extension %s', (extension) => {
    vi.mocked(extensionOf).mockReturnValue(extension);

    expect(isPassiveDocumentExtension('docs/guide')).toBe(true);
    expect(isOperationalMarkdownPath).not.toHaveBeenCalled();
  });

  it('nominates an image extension', () => {
    vi.mocked(extensionOf).mockReturnValue('.png');
    vi.mocked(isPassiveImageExtension).mockReturnValue(true);

    expect(isPassiveDocumentExtension('assets/logo.png')).toBe(true);
    expect(isPassiveImageExtension).toHaveBeenCalledWith('assets/logo.png');
  });

  it.each(['.svg', '.txt', '.ts', ''])('does not nominate the extension %j', (extension) => {
    vi.mocked(extensionOf).mockReturnValue(extension);

    expect(isPassiveDocumentExtension('docs/file')).toBe(false);
  });
});
