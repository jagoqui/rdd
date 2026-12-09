import type {
  ObservedRole,
  ObservedRoleOutcome,
  ObserveRolePorts,
} from '#telemetry/application/observe-role/observe-role.model.ts';
import { REASON_CODE } from '#telemetry/domain/reason-code/reason-code.constants.ts';
import { toModelName } from '#telemetry/domain/reason-code/to-model-name.ts';
import { toVerbName } from '#telemetry/domain/reason-code/to-verb-name.ts';

const THREW = 'threw';

// The failure code, or `threw` when the run raised; a reason that is not shaped like a code is dropped.
const reasonOf = (outcome: ObservedRoleOutcome | undefined): { readonly reason?: string } => {
  if (outcome === undefined) {
    return { reason: THREW };
  }
  return outcome.kind === 'failed' && REASON_CODE.test(outcome.reason) ? { reason: outcome.reason } : {};
};

// Times one reviewer role run and reports it. The outcome and a thrown error pass through untouched.
export const observeRole = async <Outcome extends ObservedRoleOutcome>(
  { sink, clock }: ObserveRolePorts,
  { role, backend, model, contextBytes }: ObservedRole,
  run: () => Promise<Outcome>,
): Promise<Outcome> => {
  const startedAt = clock.now();
  const finish = (outcome: Outcome | undefined): void => {
    const usage = outcome?.kind === 'completed' ? outcome.usage : undefined;
    sink.emitRole({
      role: toVerbName(role),
      backend: REASON_CODE.test(backend) ? backend : 'unknown',
      model: toModelName(model),
      outcome: outcome?.kind === 'completed' ? 'ok' : 'error',
      ...reasonOf(outcome),
      contextBytes,
      ...(usage === undefined ? {} : { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens }),
      durationMs: Math.max(0, clock.now().getTime() - startedAt.getTime()),
      startedAt,
    });
  };
  try {
    const outcome = await run();
    finish(outcome);
    return outcome;
  } catch (error) {
    finish(undefined);
    throw error;
  }
};
