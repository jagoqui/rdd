import type { ModePorts } from '#mode/application/ports/mode-ports.port.ts';
import { readModeStatus } from '#mode/application/read-mode-status/read-mode-status.use-case.ts';
import { gateModeOperation } from '#mode/domain/mode-gate/gate-mode-operation/gate-mode-operation.ts';
import type { ModeGate, ModeOperation } from '#mode/domain/mode-gate/mode-gate.model.ts';

export const authorizeModeOperation = async (
  ports: ModePorts,
  worktree: string,
  operation: ModeOperation,
): Promise<ModeGate> => gateModeOperation(await readModeStatus(ports, worktree), operation);
