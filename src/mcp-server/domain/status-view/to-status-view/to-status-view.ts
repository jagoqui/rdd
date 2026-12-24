import { STATUS_PHASES } from '#mcp-server/domain/status-view/status-view.constants.ts';
import type { PendingInputView, StatusPhase, StatusView } from '#mcp-server/domain/status-view/status-view.model.ts';

type Wire = Readonly<Record<string, unknown>>;

const isWire = (value: unknown): value is Wire => typeof value === 'object' && value !== null && !Array.isArray(value);

const field = (wire: Wire, key: string): unknown => Reflect.get(wire, key);

const text = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

const phaseOf = (value: unknown): StatusPhase | undefined => STATUS_PHASES.find((phase) => phase === value);

const firstStep = (wire: Wire): Wire | undefined => {
  const forecast = field(wire, 'forecast');
  const steps = isWire(forecast) ? field(forecast, 'steps') : undefined;
  return Array.isArray(steps) && isWire(steps[0]) ? steps[0] : undefined;
};

const describe = (wire: Wire, phase: StatusPhase): string => {
  const stop = field(wire, 'stop');
  const own = phase === 'stop' && isWire(stop) ? text(field(stop, 'description')) : text(field(wire, 'description'));
  const step = firstStep(wire);
  return own ?? (step === undefined ? undefined : text(field(step, 'description'))) ?? '';
};

const pendingOf = (wire: Wire): ReadonlyArray<PendingInputView> => {
  const inputs = field(wire, 'inputs');
  if (!Array.isArray(inputs)) {
    return [];
  }
  return inputs.filter(isWire).flatMap((input) => {
    const role = text(field(input, 'role'));
    const lens = text(field(input, 'lens'));
    const order = field(input, 'order');
    return role === undefined
      ? []
      : [
          {
            role,
            ...(lens === undefined ? {} : { lens }),
            ...(typeof order === 'number' ? { order } : {}),
          },
        ];
  });
};

const horizonOf = (wire: Wire): 'partial' | 'terminal' | undefined => {
  const forecast = field(wire, 'forecast');
  const horizon = isWire(forecast) ? field(forecast, 'horizon') : undefined;
  return horizon === 'partial' || horizon === 'terminal' ? horizon : undefined;
};

// Reads a `status` result and keeps only what the view shows. It never copies the lineage, the revision, the target
// identity, a command or its arguments: those stay in the tool result, which is the only authority.
export const toStatusView = (result: unknown): StatusView | undefined => {
  if (!isWire(result)) {
    return undefined;
  }
  const phase = phaseOf(field(result, 'action'));
  const reason = text(field(result, 'reason_code'));
  if (phase === undefined || reason === undefined) {
    return undefined;
  }
  const target = field(result, 'target');
  const targetKind = isWire(target) ? text(field(target, 'kind')) : undefined;
  const horizon = horizonOf(result);
  return {
    phase,
    reason,
    description: describe(result, phase),
    ...(horizon === undefined ? {} : { horizon }),
    ...(targetKind === undefined ? {} : { targetKind }),
    pending: pendingOf(result),
  };
};
