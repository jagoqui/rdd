import type { CapturePorts } from '#review-capture/application/capture/capture.model.ts';
import { UNFROZEN_POLICY } from '#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.constants.ts';
import type {
  PreparedValidatorPrompt,
  ValidatorPromptInput,
} from '#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.model.ts';
import { readFixFindings } from '#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts';
import { buildRolePrompt } from '#review-capture/domain/role-prompt/build-role-prompt/build-role-prompt.ts';
import { renderEvidenceBlock } from '#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts';
import { buildValidatorRequest } from '#review-capture/domain/validator/build-validator-request/build-validator-request.ts';
import { renderValidatorInput } from '#review-capture/domain/validator/render-validator-input/render-validator-input.ts';

export const prepareValidatorPrompt = async (
  { contexts, schemas, limits }: Pick<CapturePorts, 'contexts' | 'schemas' | 'limits'>,
  { record, fixTarget, changedPaths, requestHash }: ValidatorPromptInput,
): Promise<PreparedValidatorPrompt> => {
  const fixFindings = readFixFindings(record.capture);
  if (fixFindings === undefined) {
    return { kind: 'refused', reason: 'capture_binding_mismatch' };
  }
  const outcome = await contexts.read(fixTarget, limits);
  if (outcome.kind === 'unreadable') {
    return { kind: 'refused', reason: 'candidate_unreadable' };
  }
  if (outcome.kind === 'over_budget') {
    return { kind: 'refused', reason: 'lens_context_budget_exceeded' };
  }
  const request = buildValidatorRequest({
    policy: UNFROZEN_POLICY,
    fixFindings,
    correctionPaths: changedPaths,
    correctionTargetIdentity: fixTarget.identity,
    requestHash,
  });
  const prompt = buildRolePrompt({
    role: 'validator',
    inputText: renderValidatorInput(request),
    evidenceText: renderEvidenceBlock(outcome.context),
    schemaText: schemas.validator,
    budgetBytes: limits.promptBudgetBytes,
  });
  return prompt.kind === 'over_budget'
    ? { kind: 'refused', reason: 'lens_context_budget_exceeded' }
    : { kind: 'ready', prompt: prompt.prompt, request };
};
