export interface DangerousSinkEntry {
  readonly id: string;
  readonly cwe: number;
  readonly extensions: ReadonlyArray<string>;
  readonly pattern: RegExp;
}

export type CommentSyntax = 'hash' | 'dash' | 'slash' | 'unknown';
