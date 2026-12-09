import type { CollectPlanner } from '#review-start/application/ports/collect-planner.port.ts';
import type { ConsentComposer } from '#review-start/application/ports/consent-composer.port.ts';
import type { StartAssessor } from '#review-start/application/ports/start-assessor.port.ts';
import type { StartBackendGate } from '#review-start/application/ports/start-backend-gate.port.ts';
import type { StartBudgetGate } from '#review-start/application/ports/start-budget-gate.port.ts';
import type { StartMirrorGate } from '#review-start/application/ports/start-mirror-gate.port.ts';
import type { StartModeGate } from '#review-start/application/ports/start-mode-gate.port.ts';
import type { StartRecordStore } from '#review-start/application/ports/start-record-store.port.ts';
import type { TokenSource } from '#review-start/application/ports/token-source.port.ts';

export interface ReviewStartPorts {
  readonly worktree: string;
  readonly assessor: StartAssessor;
  readonly records: StartRecordStore;
  readonly mode: StartModeGate;
  readonly mirror?: StartMirrorGate;
  readonly backend: StartBackendGate;
  readonly budget: StartBudgetGate;
  readonly collect: CollectPlanner;
  readonly consent: ConsentComposer;
  readonly tokens: TokenSource;
}
