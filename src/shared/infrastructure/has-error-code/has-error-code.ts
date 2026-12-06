export const hasErrorCode = (error: unknown, codes: ReadonlyArray<string>): boolean =>
  error instanceof Error && 'code' in error && typeof error.code === 'string' && codes.includes(error.code);
