import { PLACEHOLDER_PATTERN } from '#review-capture/domain/lens-result/lens-result.constants.ts';

export const isConcreteText = (text: string): boolean => text.trim() !== '' && !PLACEHOLDER_PATTERN.test(text);
