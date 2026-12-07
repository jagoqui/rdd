import type { FrozenReviewerBackend } from '#reviewer-backend/domain/frozen-reviewer-backend/frozen-reviewer-backend.model.ts';
import type { ReviewerModels } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

export const resolveRoleModels = (models: ReviewerModels): FrozenReviewerBackend['roles'] | undefined => {
  const lens = models.roles.lens ?? models.default;
  const refuter = models.roles.refuter ?? models.default;
  const validator = models.roles.validator ?? models.default;
  return lens === undefined || refuter === undefined || validator === undefined
    ? undefined
    : { lens, refuter, validator };
};
