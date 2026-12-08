import { RepositoryFeatureUnsupportedError } from '#snapshot/domain/refusal/repository-feature-unsupported-error/repository-feature-unsupported.error.ts';
import type { UnsupportedFeature } from '#snapshot/domain/refusal/unsupported-feature.model.ts';
import { freezeWorktree } from '#testing/fixtures/git-oracle/freeze-worktree.fixture.ts';

export const expectFreezeRefused = async (
  worktree: string,
  feature: UnsupportedFeature,
  path?: string,
): Promise<RepositoryFeatureUnsupportedError> => {
  const error = await freezeWorktree(worktree).then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof RepositoryFeatureUnsupportedError)) {
    throw new Error(`expected a ${feature} refusal, got ${String(error)}`);
  }
  expect(error.code).toBe('repository_feature_unsupported');
  expect(error.feature).toBe(feature);
  if (path !== undefined) {
    expect(error.paths).toContain(path);
  }
  return error;
};
