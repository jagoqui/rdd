import { INPUT_HEADING, OUTPUT_SCHEMA_HEADING } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';
import type { PromptAssembly, RolePromptOutcome } from '#review-capture/domain/role-prompt/role-prompt.model.ts';

export const assemblePrompt = ({ instruction, input, schemaText, budgetBytes }: PromptAssembly): RolePromptOutcome => {
  const prompt = `${instruction}\n\n${INPUT_HEADING}\n${input}\n\n${OUTPUT_SCHEMA_HEADING}\n${schemaText}`;
  const bytes = Buffer.byteLength(prompt, 'utf8');
  return bytes > budgetBytes ? { kind: 'over_budget', bytes } : { kind: 'ready', prompt, bytes };
};
