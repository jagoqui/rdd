import { randomBytes } from 'node:crypto';
import { join } from 'node:path';

import { assessCandidate } from '#assessment/application/assess-candidate/assess-candidate.use-case.ts';
import { canonicalWorktreePath, createAssessmentPorts } from '#compose-assessment.ts';
import { createStartBudgetGate } from '#compose-budget-gate.ts';
import { createCaptureRecordStore } from '#compose-capture-store.ts';
import { createCollectPlanner } from '#compose-collect-planner.ts';
import { buildConsentEnvelope } from '#consent/domain/consent-envelope/build-consent-envelope/build-consent-envelope.ts';
import { normalizeConsentLocale } from '#consent/domain/consent-locale/normalize-consent-locale/normalize-consent-locale.ts';
import { authorizeModeOperation } from '#mode/application/authorize-mode-operation/authorize-mode-operation.use-case.ts';
import {
  DEFAULT_SETTINGS_DIR,
  SETTINGS_FILE_NAME,
} from '#mode/domain/workspace-settings/workspace-settings.constants.ts';
import { createLocalModePorts } from '#mode/infrastructure/local-mode-ports/create-local-mode-ports.ts';
import type { ConsentComposer } from '#review-start/application/ports/consent-composer.port.ts';
import type { ReviewStartPorts } from '#review-start/application/ports/review-start-ports.port.ts';
import type { StartAssessor } from '#review-start/application/ports/start-assessor.port.ts';
import type { StartBackendGate } from '#review-start/application/ports/start-backend-gate.port.ts';
import type { StartModeGate } from '#review-start/application/ports/start-mode-gate.port.ts';
import type { StartRecordStore } from '#review-start/application/ports/start-record-store.port.ts';
import type { TokenSource } from '#review-start/application/ports/token-source.port.ts';
import type { ReviewStateStore } from '#review-state/application/ports/review-state-store.port.ts';
import { lineageIdFor } from '#review-state/domain/lineage-id/lineage-id-for/lineage-id-for.ts';
import { createFileStoreLock } from '#review-state/infrastructure/file-store-lock/file-store-lock.adapter.ts';
import { createLocalReviewStateStore } from '#review-state/infrastructure/local-review-state-store/local-review-state-store.adapter.ts';
import { resolveConfiguredBackend } from '#reviewer-backend/application/resolve-configured-backend/resolve-configured-backend.use-case.ts';
import { createEnvReviewerCredentials } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.adapter.ts';
import { createLocalReviewerSettingsSource } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/local-reviewer-settings-source.adapter.ts';
import type { Clock } from '#shared/application/ports/clock.port.ts';
import type { ExclusiveFileWriter } from '#shared/application/ports/exclusive-file-writer.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

const ACKNOWLEDGEMENT_TOKEN_BYTES = 32;

interface ReviewPortsOptions {
  readonly fs: RepositoryFs;
  readonly writer: ExclusiveFileWriter;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly homeDir: string;
  readonly worktree: string;
  readonly clock: Clock;
}

const createStartAssessor = (assessment: Awaited<ReturnType<typeof createAssessmentPorts>>): StartAssessor => ({
  assess: async (input) => {
    const resolution = await assessment.candidates.resolve({
      ...(input.baseRef === undefined ? {} : { baseRef: input.baseRef }),
      committedOnly: input.committedOnly ?? false,
    });
    if (resolution.kind === 'refused') {
      return { kind: 'refused', reason: resolution.reason };
    }
    const outcome = await assessCandidate({ ...assessment, candidates: { resolve: async () => resolution } }, input);
    if (outcome.outcome === 'refused') {
      return { kind: 'refused', reason: outcome.reason };
    }
    const { assessment: assessed, wire } = outcome;
    return {
      kind: 'assessed',
      assessment: {
        risk: assessed.risk,
        reasons: wire.reasons,
        changedPaths: assessed.changedPaths,
        changedLines: assessed.changedLines,
        candidate: resolution.candidate,
        consumed: assessed.candidate.consumed,
        ...(assessed.escalation === undefined
          ? {}
          : {
              escalation: {
                item: assessed.escalation.item.number,
                id: assessed.escalation.item.id,
                reason: assessed.escalation.reason,
              },
            }),
      },
    };
  },
});

const createStartModeGate = (options: ReviewPortsOptions): StartModeGate => {
  const ports = createLocalModePorts(options);
  return {
    authorize: async (operation) => {
      const gate = await authorizeModeOperation(ports, options.worktree, operation);
      return gate.allowed
        ? { allowed: true }
        : { allowed: false, source: gate.source, continuation: gate.continuation };
    },
  };
};

const createStartBackendGate = (options: ReviewPortsOptions): StartBackendGate => {
  const settings = createLocalReviewerSettingsSource({
    fs: options.fs,
    env: options.env,
    homeDir: options.homeDir,
    workspaceSettingsPath: join(options.worktree, DEFAULT_SETTINGS_DIR, SETTINGS_FILE_NAME),
  });
  const credentials = createEnvReviewerCredentials(options.env);
  return {
    resolve: async () => {
      const resolution = await resolveConfiguredBackend({ settings, credentials });
      return resolution.kind === 'ready'
        ? { kind: 'ready', backend: resolution.backend }
        : { kind: 'unavailable', reason: resolution.reason };
    },
  };
};

const createConsentComposer = (): ConsentComposer => ({
  compose: ({ locale, risk, reasons, changedPaths, changedLines, startArguments }) => {
    const normalized = normalizeConsentLocale(locale);
    return buildConsentEnvelope({
      locale: normalized.locale,
      localeFallback: normalized.fallback,
      risk,
      reasons,
      changedPaths,
      changedLines,
      startArguments,
    });
  },
});

const createTokenSource = (): TokenSource => ({
  next: () => randomBytes(ACKNOWLEDGEMENT_TOKEN_BYTES).toString('hex'),
});

const createStateStore = (options: ReviewPortsOptions, reviewTransactionsDir: string): ReviewStateStore =>
  createLocalReviewStateStore({
    fs: options.fs,
    lock: createFileStoreLock({ lockPath: join(reviewTransactionsDir, 'v2', 'LOCK') }),
    reviewTransactionsDir,
    clock: options.clock,
  });

const createStartRecordStore = (store: ReviewStateStore): StartRecordStore => {
  return {
    lineageFor: lineageIdFor,
    createOrReplayStart: (request) => store.createOrReplayStart(request),
    read: (lineage) => store.read(lineage),
  };
};

// Composition root for START and STATUS: the only place that joins assessment, snapshot, mode, consent and review-state.
export const createReviewPorts = async (requested: ReviewPortsOptions): Promise<ReviewStartPorts> => {
  const options = { ...requested, worktree: await canonicalWorktreePath(requested.worktree) };
  const repository = createRepositoryPorts({ fs: options.fs });
  const layout = await repository.layoutReader.discover(options.worktree, []);
  const stateStore = createStateStore(options, join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions'));
  return {
    worktree: layout.worktree,
    assessor: createStartAssessor(await createAssessmentPorts(options.fs, options.worktree)),
    records: createStartRecordStore(stateStore),
    mode: createStartModeGate({ ...options, worktree: layout.worktree }),
    backend: createStartBackendGate({ ...options, worktree: layout.worktree }),
    budget: createStartBudgetGate(repository.openObjectDatabase(layout.commonDir, DEFAULT_NAMESPACE)),
    collect: createCollectPlanner(createCaptureRecordStore(stateStore)),
    consent: createConsentComposer(),
    tokens: createTokenSource(),
  };
};
