export const startsWithBytes = (content: Uint8Array, prefix: Uint8Array): boolean =>
  content.length >= prefix.length && prefix.every((byte, index) => content[index] === byte);
