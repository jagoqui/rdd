import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import type {
  ReviewerBackendState,
  ReviewerRoleModelState,
} from '#review-state/domain/review-state/review-state.model.ts';

const parseRoleModel = (value: unknown): ReviewerRoleModelState | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { model, reasoningEffort } = value;
  const isValid =
    typeof model === 'string' && model !== '' && (reasoningEffort === undefined || typeof reasoningEffort === 'string');
  if (!isValid) {
    return undefined;
  }
  return typeof reasoningEffort === 'string' ? { model, reasoningEffort } : { model };
};

export const parseReviewerBackend = (value: unknown): ReviewerBackendState | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { baseUrl, temperature, roles } = value;
  if (!isRecord(roles)) {
    return undefined;
  }
  const { lens: rawLens, refuter: rawRefuter, validator: rawValidator } = roles;
  const lens = parseRoleModel(rawLens);
  const refuter = parseRoleModel(rawRefuter);
  const validator = parseRoleModel(rawValidator);
  const isValid =
    typeof baseUrl === 'string' &&
    typeof temperature === 'number' &&
    lens !== undefined &&
    refuter !== undefined &&
    validator !== undefined;
  return isValid ? { baseUrl, temperature, roles: { lens, refuter, validator } } : undefined;
};
