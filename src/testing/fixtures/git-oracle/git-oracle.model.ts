export interface OracleResult {
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly paths: ReadonlyArray<string>;
}
