import { parseReviewerModels } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-models/parse-reviewer-models.ts';
import type { ReviewerModels } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

export const parseWorkspaceReviewerModels = (raw: unknown): ReviewerModels => parseReviewerModels(raw) ?? { roles: {} };
