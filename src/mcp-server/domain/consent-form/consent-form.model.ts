export interface ConsentFormChoice {
  readonly answer: 'granted' | 'declined';
  readonly label: string;
  readonly effect: string;
  // The exact tokens of the provider-issued invocation of this choice, operation first.
  readonly command: ReadonlyArray<string>;
}

export interface ConsentForm {
  readonly message: string;
  readonly choices: readonly [ConsentFormChoice, ConsentFormChoice];
}
