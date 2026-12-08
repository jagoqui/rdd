import type { CapturePorts, CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';
import type { RoleBinding } from '#review-capture/domain/role-binding/role-binding.model.ts';
import { buildLensPrompt } from '#review-capture/domain/role-prompt/build-lens-prompt/build-lens-prompt.ts';

type PreparedLensPrompt =
  | { readonly kind: 'ready'; readonly prompt: string; readonly manifestPaths: ReadonlyArray<string> }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal };

export const prepareLensPrompt = async (
  { contexts, schemas, limits }: Pick<CapturePorts, 'contexts' | 'schemas' | 'limits'>,
  record: CaptureRecord,
  lens: ReviewLens,
  binding: RoleBinding,
): Promise<PreparedLensPrompt> => {
  const outcome = await contexts.read(record.target, limits);
  if (outcome.kind === 'unreadable') {
    return { kind: 'refused', reason: 'candidate_unreadable' };
  }
  if (outcome.kind === 'over_budget') {
    return { kind: 'refused', reason: 'lens_context_budget_exceeded' };
  }
  const prompt = buildLensPrompt({
    binding,
    lens,
    targetIdentity: record.target.identity,
    context: outcome.context,
    schemaText: schemas.lens,
    budgetBytes: limits.promptBudgetBytes,
  });
  return prompt.kind === 'over_budget'
    ? { kind: 'refused', reason: 'lens_context_budget_exceeded' }
    : { kind: 'ready', prompt: prompt.prompt, manifestPaths: outcome.context.manifest.map(({ path }) => path) };
};
