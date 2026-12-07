export interface Feature {
  readonly name: string;
  readonly supported: boolean;
  readonly requires: ReadonlyArray<string>;
}
