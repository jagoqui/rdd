import { extensionOf } from '#assessment/domain/passive-content/extension-of/extension-of.ts';
import { isPassiveImageExtension } from '#assessment/domain/passive-content/is-passive-image-extension/is-passive-image-extension.ts';

vi.mock('#assessment/domain/passive-content/extension-of/extension-of.ts');

describe('isPassiveImageExtension', () => {
  it.each(['.png', '.jpg', '.jpeg', '.gif'])('accepts the extension %s', (extension) => {
    vi.mocked(extensionOf).mockReturnValue(extension);

    expect(isPassiveImageExtension('assets/logo')).toBe(true);
    expect(extensionOf).toHaveBeenCalledWith('assets/logo');
  });

  it.each(['.svg', '.webp', '.md', ''])('refuses the extension %j', (extension) => {
    vi.mocked(extensionOf).mockReturnValue(extension);

    expect(isPassiveImageExtension('assets/logo')).toBe(false);
  });
});
