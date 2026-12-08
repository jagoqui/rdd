export interface TransitionArgument {
  readonly name: string;
  readonly value: string;
  readonly token: string;
}

export interface TransitionCommand {
  readonly operation: string;
  readonly command: string;
  readonly arguments: ReadonlyArray<TransitionArgument>;
}

export interface TransitionInput {
  readonly name: string;
  readonly value: string;
}
