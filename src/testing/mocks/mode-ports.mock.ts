import type { ModePorts } from '#mode/application/ports/mode-ports.port.ts';
import type { CloneHead, OverrideRecord } from '#mode/domain/clone-override/clone-override.model.ts';
import type { LevelSetting, ModeValue } from '#mode/domain/mode-setting/mode-setting.model.ts';

export const FIXED_NOW = new Date('2026-12-06T10:20:30.456Z');

export const createModePortsMock = () =>
  ({
    global: {
      read: vi.fn(async (): Promise<LevelSetting> => 'unset'),
      isSetByEnvironment: vi.fn((): boolean => false),
      write: vi.fn(async (_mode: ModeValue, _recordedAt: Date): Promise<void> => undefined),
    },
    workspace: { read: vi.fn(async (_worktree: string): Promise<LevelSetting> => 'unset') },
    clone: {
      readHead: vi.fn(async (_worktree: string): Promise<CloneHead> => ({ kind: 'empty' })),
      publish: vi.fn(async (_worktree: string, _record: OverrideRecord): Promise<boolean> => true),
    },
    clock: { now: vi.fn(() => FIXED_NOW) },
  }) satisfies ModePorts;
