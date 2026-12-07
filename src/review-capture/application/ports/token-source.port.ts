export interface TokenSource {
  readonly next: () => string;
}
