import type { CloneModeChange } from '#mode/application/change-clone-mode/clone-mode-change.model.ts';
import type { ModeCommandResult } from '#mode/application/mode-command/mode-command.model.ts';
import type { ModePorts } from '#mode/application/ports/mode-ports.port.ts';
import { readModeStatus } from '#mode/application/read-mode-status/read-mode-status.use-case.ts';
import { settleLevelSetting } from '#mode/application/settle-level-setting/settle-level-setting.ts';
import type {
  CloneChangePlan,
  CloneChangeRefusal,
  CloneHead,
} from '#mode/domain/clone-override/clone-override.model.ts';
import { planCloneChange } from '#mode/domain/clone-override/plan-clone-change/plan-clone-change.ts';

const readHeadOrUndefined = async (ports: ModePorts, worktree: string): Promise<CloneHead | undefined> => {
  try {
    return await ports.clone.readHead(worktree);
  } catch {
    return undefined;
  }
};

const planFor = async (ports: ModePorts, head: CloneHead, change: CloneModeChange): Promise<CloneChangePlan> => {
  const global = await settleLevelSetting(ports.global.read());
  return planCloneChange({
    head,
    mode: change.action === 'disable' ? 'off' : 'inherit',
    ...(change.expectedRevision === undefined ? {} : { expectedRevision: change.expectedRevision }),
    globalIsOff: global === 'off' || global === 'invalid',
    recordedAt: ports.clock.now(),
  });
};

const execute = async (
  ports: ModePorts,
  worktree: string,
  plan: CloneChangePlan,
): Promise<'applied' | 'unchanged' | CloneChangeRefusal> => {
  if (plan.kind === 'refuse') {
    return plan.reason;
  }
  if (plan.kind === 'keep') {
    return 'unchanged';
  }
  return (await ports.clone.publish(worktree, plan.record)) ? 'applied' : 'clone_mode_revision_mismatch';
};

export const changeCloneMode = async (
  ports: ModePorts,
  worktree: string,
  change: CloneModeChange,
): Promise<ModeCommandResult> => {
  const head = await readHeadOrUndefined(ports, worktree);
  const outcome =
    head === undefined ? 'clone_mode_unavailable' : await execute(ports, worktree, await planFor(ports, head, change));
  const status = await readModeStatus(ports, worktree);
  return outcome === 'applied' || outcome === 'unchanged'
    ? { outcome, status }
    : { outcome: 'refused', reason: outcome, status };
};
