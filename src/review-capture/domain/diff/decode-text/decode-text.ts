const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

export const decodeText = (bytes: Uint8Array): string | undefined => {
  try {
    return decoder.decode(bytes);
  } catch {
    return undefined;
  }
};
