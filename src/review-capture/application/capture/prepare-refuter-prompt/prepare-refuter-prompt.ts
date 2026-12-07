import type { CapturePorts, CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { RefuterRequest } from '#review-capture/domain/refuter/refuter.model.ts';
import { renderRefuterInput } from '#review-capture/domain/refuter/render-refuter-input/render-refuter-input.ts';
import { buildRolePrompt } from '#review-capture/domain/role-prompt/build-role-prompt/build-role-prompt.ts';
import { renderEvidenceBlock } from '#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts';
import { renderManifestLine } from '#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts';

type PreparedRefuterPrompt =
  | { readonly kind: 'ready'; readonly prompt: string }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal };

export const prepareRefuterPrompt = async (
  { contexts, schemas, limits }: Pick<CapturePorts, 'contexts' | 'schemas' | 'limits'>,
  record: CaptureRecord,
  request: RefuterRequest,
): Promise<PreparedRefuterPrompt> => {
  const outcome = await contexts.read(record.target, limits);
  if (outcome.kind === 'unreadable') {
    return { kind: 'refused', reason: 'candidate_unreadable' };
  }
  if (outcome.kind === 'over_budget') {
    return { kind: 'refused', reason: 'lens_context_budget_exceeded' };
  }
  const prompt = buildRolePrompt({
    role: 'refuter',
    inputText: renderRefuterInput(request),
    evidenceText: `${renderManifestLine(outcome.context.manifest)}\n${renderEvidenceBlock(outcome.context)}`,
    schemaText: schemas.refuter,
    budgetBytes: limits.promptBudgetBytes,
  });
  return prompt.kind === 'over_budget'
    ? { kind: 'refused', reason: 'lens_context_budget_exceeded' }
    : { kind: 'ready', prompt: prompt.prompt };
};
