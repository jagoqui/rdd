const STRICT_DECODER = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

export const isValidUtf8 = (content: Uint8Array): boolean => {
  try {
    STRICT_DECODER.decode(content);
    return true;
  } catch {
    return false;
  }
};
