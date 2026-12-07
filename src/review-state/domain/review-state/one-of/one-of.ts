export const oneOf = <T extends string>(options: ReadonlyArray<T>, value: unknown): T | undefined =>
  options.find((option) => option === value);
