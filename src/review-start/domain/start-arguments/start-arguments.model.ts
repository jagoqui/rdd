import type { UntrackedDeclaration } from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';

export interface StartArgument {
  readonly name: string;
  readonly value: string;
}

export interface StartArgumentsInput {
  readonly targetEvidence: string;
  readonly baseRef?: string;
  readonly committedOnly?: boolean;
  readonly workspaceOverlay?: boolean;
  readonly untracked?: UntrackedDeclaration;
  readonly projection?: 'workspace' | 'staged';
  readonly agent?: string;
  readonly focus?: string;
  readonly lenses?: ReadonlyArray<string>;
  readonly lensesReason?: string;
  readonly escalateItem?: number | string;
  readonly escalateReason?: string;
  readonly locale?: string;
}
