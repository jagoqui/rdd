export type AutoCrlf = 'true' | 'false' | 'input';

export type CrlfAction = 'binary' | 'text' | 'auto';

export interface TextStats {
  nul: number;
  lonecr: number;
  lonelf: number;
  crlf: number;
  printable: number;
  nonprintable: number;
}
