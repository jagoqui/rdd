import assessmentSchema from '#assessment/domain/assessment-wire/rdd-review-assessment.schema.json' with {
  type: 'json',
};
import consentSchema from '#consent/domain/consent-envelope/rdd-review-integration-consent-v3.schema.json' with {
  type: 'json',
};
import repositoriesSchema from '#cross-repository/domain/repositories-wire/rdd-review-repositories.schema.json' with {
  type: 'json',
};
import modeStatusSchema from '#mode/domain/mode-status/rdd-mode-status.schema.json' with { type: 'json' };
import abandonedSchema from '#review-abandon/domain/abandoned-wire/rdd-review-abandoned.schema.json' with {
  type: 'json',
};
import acknowledgedSchema from '#review-acknowledge/domain/acknowledged-wire/rdd-review-acknowledged.schema.json' with {
  type: 'json',
};
import capabilitiesSchema from '#review-capabilities/domain/capabilities-wire/rdd-review-capabilities-v2.6.schema.json' with {
  type: 'json',
};
import captureRecordedSchema from '#review-capture/domain/capture-wire/rdd-review-capture-recorded.schema.json' with {
  type: 'json',
};
import captureRefusedSchema from '#review-capture/domain/capture-wire/rdd-review-capture-refused.schema.json' with {
  type: 'json',
};
import captureRejectedSchema from '#review-capture/domain/capture-wire/rdd-review-capture-rejected.schema.json' with {
  type: 'json',
};
import captureDryRunSchema from '#review-capture/domain/capture-wire/rdd-review-capture-result-dry-run.schema.json' with {
  type: 'json',
};
import captureUnavailableSchema from '#review-capture/domain/capture-wire/rdd-review-capture-unavailable.schema.json' with {
  type: 'json',
};
import reviewerSchema from '#review-capture/domain/lens-result/rdd-review-lens-result.schema.json' with {
  type: 'json',
};
import refuterSchema from '#review-capture/domain/refuter/rdd-review-refuter-result.schema.json' with { type: 'json' };
import validatorSchema from '#review-capture/domain/validator/rdd-review-validator-result.schema.json' with {
  type: 'json',
};
import failureSchema from '#review-command/domain/failure-envelope/rdd-review-integration-failure.schema.json' with {
  type: 'json',
};
import authorityInspectionSchema from '#review-inspect-authority/domain/authority-inspection-wire/rdd-review-authority-inspection.schema.json' with {
  type: 'json',
};
import invalidatedSchema from '#review-invalidate/domain/invalidated-wire/rdd-review-invalidated.schema.json' with {
  type: 'json',
};
import reclaimedSchema from '#review-reclaim/domain/reclaimed-wire/rdd-review-reclaimed.schema.json' with {
  type: 'json',
};
import recoveredSchema from '#review-recover/domain/recovered-wire/rdd-review-recovered.schema.json' with {
  type: 'json',
};
import reopenedSchema from '#review-reopen-results/domain/reopened-wire/rdd-review-result-reopened.schema.json' with {
  type: 'json',
};
import repairedSchema from '#review-repair/domain/repaired-wire/rdd-review-repaired.schema.json' with { type: 'json' };
import startSchema from '#review-start/domain/start-result/rdd-review-integration-start-v4.schema.json' with {
  type: 'json',
};
import selectionSchema from '#review-start/domain/start-result/rdd-review-intended-untracked-selection.schema.json' with {
  type: 'json',
};
import statusSchema from '#review-start/domain/start-result/rdd-review-status.schema.json' with { type: 'json' };
import gateResultSchema from '#review-validate/domain/gate-result-wire/rdd-review-gate-result.schema.json' with {
  type: 'json',
};

const ROLE_SCHEMA_PREFIX = 'https://rdd.local/schema/review/';

export const PUBLISHED_SCHEMAS: ReadonlyMap<string, object> = new Map<string, object>([
  ['rdd.review-status/v1', statusSchema],
  ['rdd.review-integration.start/v4', startSchema],
  ['rdd.review-intended-untracked-selection/v1', selectionSchema],
  ['rdd.review-integration.consent/v3', consentSchema],
  ['rdd.review-assessment/v1', assessmentSchema],
  ['rdd.review-acknowledged/v1', acknowledgedSchema],
  ['rdd.review-invalidated/v1', invalidatedSchema],
  ['rdd.review-abandoned/v1', abandonedSchema],
  ['rdd.review-reclaimed/v1', reclaimedSchema],
  ['rdd.review-result-reopened/v1', reopenedSchema],
  ['rdd.review-recovered/v1', recoveredSchema],
  ['rdd.review-repaired/v1', repairedSchema],
  ['rdd.review-authority-inspection/v1', authorityInspectionSchema],
  ['rdd.review-repositories/v1', repositoriesSchema],
  ['rdd.review-gate-result/v1', gateResultSchema],
  ['rdd.review-integration.failure/v2', failureSchema],
  ['rdd.review-integration.capabilities/v2.6', capabilitiesSchema],
  ['rdd.rdd-mode-status/v1', modeStatusSchema],
  ['rdd.review-capture-recorded/v1', captureRecordedSchema],
  ['rdd.review-capture-rejected/v1', captureRejectedSchema],
  ['rdd.review-capture-refused/v1', captureRefusedSchema],
  ['rdd.review-capture-unavailable/v1', captureUnavailableSchema],
  ['rdd.review-capture-result-dry-run/v1', captureDryRunSchema],
  [`${ROLE_SCHEMA_PREFIX}reviewer/v1`, reviewerSchema],
  [`${ROLE_SCHEMA_PREFIX}refuter/v1`, refuterSchema],
  [`${ROLE_SCHEMA_PREFIX}validator/v1`, validatorSchema],
]);
