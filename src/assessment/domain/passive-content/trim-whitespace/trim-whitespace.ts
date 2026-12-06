const SURROUNDING_WHITESPACE = /^[\s\u0085]+|[\s\u0085]+$/g;

export const trimWhitespace = (value: string): string => value.replace(SURROUNDING_WHITESPACE, '');
