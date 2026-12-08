import type { CapturePortsOptions } from '#compose.model.ts';
import { createCapturePorts } from '#compose-capture.ts';
import { ERROR_OUTCOMES } from '#compose-verb-handlers-capture-flags.constants.ts';
import type { BindingFlags, CaptureVerbName, InvalidFlag, Parsed } from '#compose-verb-handlers-capture-flags.model.ts';
import type { ValidationPorts } from '#review-capture/application/capture/capture-validation/capture-validation.model.ts';
import type { CaptureWire } from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';
import type { VerbResult } from '#review-command/application/ports/verb-handlers.port.ts';
import { toFailureEnvelope } from '#review-command/domain/failure-envelope/to-failure-envelope/to-failure-envelope.ts';

const toVerbResult = (wire: CaptureWire): VerbResult => ({
  isError: ERROR_OUTCOMES.includes(wire.outcome),
  body: wire,
});

const failureResult = (verb: CaptureVerbName, { code, flag }: InvalidFlag): VerbResult => ({
  isError: true,
  body: toFailureEnvelope({ operation: `review.${verb}` as const, code, detail: flag }),
});

// `--target` and `--expected-revision` are the binding the server rendered: a target that is not the stored record's
// refuses before any use case runs; the revision is checked by each use case against the record's phase revision.
export const respond = async <Flags extends BindingFlags>(
  options: CapturePortsOptions,
  verb: CaptureVerbName,
  request: Parsed<Flags>,
  run: (ports: ValidationPorts, flags: Flags) => Promise<CaptureWire>,
): Promise<VerbResult> => {
  if (request.kind === 'invalid') {
    return failureResult(verb, request);
  }
  const { lineage, target } = request.value;
  const ports = await createCapturePorts(options);
  const record = await ports.store.read(lineage);
  if (record !== undefined && record.target.identity !== target) {
    return toVerbResult(toRefusedWire(`review/${verb}` as const, lineage, 'capture_binding_mismatch'));
  }
  return toVerbResult(await run(ports, request.value));
};
