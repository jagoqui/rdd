export const compareByteArrays = (left: Uint8Array, right: Uint8Array): number => {
  const others = right.values();
  for (const byte of left) {
    const other = others.next();
    if (other.done) {
      return 1;
    }
    if (byte !== other.value) {
      return byte < other.value ? -1 : 1;
    }
  }
  return others.next().done ? 0 : -1;
};
