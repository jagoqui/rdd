export type AttributeState = true | false | string;

export type Attributes = Map<string, AttributeState>;

export type AttributeAssignment = readonly [name: string, state: AttributeState | undefined];

export interface AttributeRule {
  readonly matcher: RegExp;
  readonly basenameOnly: boolean;
  readonly assignments: ReadonlyArray<AttributeAssignment>;
}

export interface AttributeSource {
  readonly base: string;
  readonly rules: ReadonlyArray<AttributeRule>;
}
