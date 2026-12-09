import type { ObservedResult, ObserveVerbPorts } from '#telemetry/application/observe-verb/observe-verb.model.ts';
import { toReasonCode } from '#telemetry/domain/reason-code/to-reason-code.ts';
import { toVerbName } from '#telemetry/domain/reason-code/to-verb-name.ts';

// Times one verb run and reports it. The result and a thrown error pass through untouched: telemetry only watches.
export const observeVerb = async <Result extends ObservedResult>(
  { sink, clock }: ObserveVerbPorts,
  verb: string,
  run: () => Promise<Result>,
): Promise<Result> => {
  const startedAt = clock.now();
  const finish = (outcome: 'ok' | 'error' | 'threw', reason?: string): void =>
    sink.emit({
      verb: toVerbName(verb),
      outcome,
      ...(reason === undefined ? {} : { reason }),
      durationMs: Math.max(0, clock.now().getTime() - startedAt.getTime()),
      startedAt,
    });
  try {
    const result = await run();
    finish(result.isError ? 'error' : 'ok', toReasonCode(result.body));
    return result;
  } catch (error) {
    finish('threw');
    throw error;
  }
};
