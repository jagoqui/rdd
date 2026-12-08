import { extensionOf } from '#assessment/domain/passive-content/extension-of/extension-of.ts';
import { PASSIVE_IMAGE_EXTENSIONS } from '#assessment/domain/passive-content/passive-content.constants.ts';

export const isPassiveImageExtension = (path: string): boolean => PASSIVE_IMAGE_EXTENSIONS.has(extensionOf(path));
