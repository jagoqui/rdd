import { ROLE_PROMPT_BUDGET_BYTES } from '#review-capture/domain/context-limits/context-limits.constants.ts';
import { assemblePrompt } from '#review-capture/domain/role-prompt/assemble-prompt/assemble-prompt.ts';
import { renderLensInput } from '#review-capture/domain/role-prompt/render-lens-input/render-lens-input.ts';
import { renderLensInstruction } from '#review-capture/domain/role-prompt/render-lens-instruction/render-lens-instruction.ts';
import type { BuildLensPromptInput, RolePromptOutcome } from '#review-capture/domain/role-prompt/role-prompt.model.ts';

export const buildLensPrompt = ({
  binding,
  lens,
  targetIdentity,
  context,
  schemaText,
  budgetBytes = ROLE_PROMPT_BUDGET_BYTES,
}: BuildLensPromptInput): RolePromptOutcome =>
  assemblePrompt({
    instruction: renderLensInstruction(lens, context.manifest.length),
    input: renderLensInput({ binding, lens, targetIdentity, context }),
    schemaText,
    budgetBytes,
  });
