import { isCount } from '#review-state/domain/review-state/is-count/is-count.ts';
import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { oneOf } from '#review-state/domain/review-state/one-of/one-of.ts';
import { parseCapture } from '#review-state/domain/review-state/parse-capture/parse-capture.ts';
import { parseEscalation } from '#review-state/domain/review-state/parse-escalation/parse-escalation.ts';
import { parseResultReopens } from '#review-state/domain/review-state/parse-result-reopens/parse-result-reopens.ts';
import { parseReviewerBackend } from '#review-state/domain/review-state/parse-reviewer-backend/parse-reviewer-backend.ts';
import { parseTarget } from '#review-state/domain/review-state/parse-target/parse-target.ts';
import {
  CONSENT_CHANNELS,
  REVIEW_LENSES,
  REVIEW_STATE_SCHEMA,
  REVIEW_STATUSES,
  REVIEW_TIERS,
} from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReviewLens, ReviewState } from '#review-state/domain/review-state/review-state.model.ts';
import { isDefined } from '#shared/domain/is-defined/is-defined.ts';

type Optional = Pick<
  ReviewState,
  | 'lensesReason'
  | 'agent'
  | 'acknowledgementToken'
  | 'invalidationReason'
  | 'escalation'
  | 'reviewer'
  | 'capture'
  | 'resultReopens'
>;

const isOptionalText = (value: unknown): boolean => value === undefined || typeof value === 'string';

const parseLenses = (value: unknown): ReadonlyArray<ReviewLens> | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const lenses = value.map((item: unknown) => oneOf(REVIEW_LENSES, item)).filter(isDefined);
  return lenses.length === value.length ? lenses : undefined;
};

const parseOptional = (raw: Record<string, unknown>): Optional | undefined => {
  const { lensesReason, agent, acknowledgementToken, invalidationReason, escalation, reviewer, capture } = raw;
  const { resultReopens } = raw;
  const parsedReopens = resultReopens === undefined ? undefined : parseResultReopens(resultReopens);
  const parsedEscalation = escalation === undefined ? undefined : parseEscalation(escalation);
  const parsedReviewer = reviewer === undefined ? undefined : parseReviewerBackend(reviewer);
  const parsedCapture = capture === undefined ? undefined : parseCapture(capture);
  const isValid =
    [lensesReason, agent, acknowledgementToken, invalidationReason].every(isOptionalText) &&
    (escalation === undefined || parsedEscalation !== undefined) &&
    (reviewer === undefined || parsedReviewer !== undefined) &&
    (capture === undefined || parsedCapture !== undefined) &&
    (resultReopens === undefined || parsedReopens !== undefined);
  if (!isValid) {
    return undefined;
  }
  return {
    ...(typeof lensesReason === 'string' ? { lensesReason } : {}),
    ...(parsedEscalation === undefined ? {} : { escalation: parsedEscalation }),
    ...(parsedReviewer === undefined ? {} : { reviewer: parsedReviewer }),
    ...(parsedCapture === undefined ? {} : { capture: parsedCapture }),
    ...(parsedReopens === undefined ? {} : { resultReopens: parsedReopens }),
    ...(typeof agent === 'string' ? { agent } : {}),
    ...(typeof acknowledgementToken === 'string' ? { acknowledgementToken } : {}),
    ...(typeof invalidationReason === 'string' ? { invalidationReason } : {}),
  };
};

export const parseReviewState = (value: unknown): ReviewState | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { schema, lineage, worktree, correctionBudget, changedLines, createdAt } = value;
  const { status: rawStatus, tier: rawTier, consentChannel: rawChannel, target: rawTarget, lenses: rawLenses } = value;
  const status = oneOf(REVIEW_STATUSES, rawStatus);
  const tier = oneOf(REVIEW_TIERS, rawTier);
  const consentChannel = oneOf(CONSENT_CHANNELS, rawChannel);
  const target = parseTarget(rawTarget);
  const lenses = parseLenses(rawLenses);
  const optional = parseOptional(value);
  const isValid =
    schema === REVIEW_STATE_SCHEMA &&
    typeof lineage === 'string' &&
    typeof worktree === 'string' &&
    typeof createdAt === 'string' &&
    isCount(correctionBudget) &&
    isCount(changedLines) &&
    status !== undefined &&
    tier !== undefined &&
    consentChannel !== undefined &&
    target !== undefined &&
    lenses !== undefined &&
    optional !== undefined;
  if (!isValid) {
    return undefined;
  }
  return {
    schema,
    lineage,
    status,
    worktree,
    target,
    tier,
    lenses,
    ...optional,
    correctionBudget,
    changedLines,
    consentChannel,
    createdAt,
  };
};
