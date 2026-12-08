import { ROLE_PROMPT_BUDGET_BYTES } from '#review-capture/domain/context-limits/context-limits.constants.ts';
import { assemblePrompt } from '#review-capture/domain/role-prompt/assemble-prompt/assemble-prompt.ts';
import {
  REFUTER_INSTRUCTION,
  VALIDATOR_INSTRUCTION,
} from '#review-capture/domain/role-prompt/prompt-instructions.constants.ts';
import type { BuildRolePromptInput, RolePromptOutcome } from '#review-capture/domain/role-prompt/role-prompt.model.ts';

const INSTRUCTIONS = { refuter: REFUTER_INSTRUCTION, validator: VALIDATOR_INSTRUCTION } as const;

export const buildRolePrompt = ({
  role,
  inputText,
  evidenceText,
  schemaText,
  budgetBytes = ROLE_PROMPT_BUDGET_BYTES,
}: BuildRolePromptInput): RolePromptOutcome =>
  assemblePrompt({
    instruction: INSTRUCTIONS[role],
    input: `${inputText}\n${evidenceText}`,
    schemaText,
    budgetBytes,
  });
