import type { RefreshContext } from '#snapshot/application/refresh-entry/refresh-context.model.ts';
import { createCheckinSettings } from '#testing/mocks/checkin-settings.mock.ts';
import { createObjectDatabaseMock } from '#testing/mocks/object-database.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

export const createRefreshContext = (overrides: Partial<RefreshContext> = {}) => {
  const fs = createRepositoryFsMock();
  const objects = createObjectDatabaseMock();
  const attributes = { attributesFor: vi.fn(async () => new Map()) };
  const layoutReader = {
    discover: vi.fn(),
    resolveGitDir: vi.fn(async (): Promise<string | undefined> => undefined),
    resolveCommonDir: vi.fn(async (gitDir: string) => gitDir),
  };
  const refusals = { refuse: vi.fn(), throwFirst: vi.fn() };
  const leadingDirectoriesAreReal = vi.fn(async () => true);
  const context: RefreshContext = {
    fs,
    worktree: '/repo',
    objects,
    attributes,
    layoutReader,
    settings: createCheckinSettings(),
    indexStat: undefined,
    refusals,
    pendingBlobs: [],
    counters: { rehashed: 0 },
    leadingDirectoriesAreReal,
    ...overrides,
  };
  return { context, fs, objects, attributes, layoutReader, refusals, leadingDirectoriesAreReal };
};
