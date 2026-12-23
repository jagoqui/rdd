import { join } from 'node:path';
import type {
  ReplaceOutcome,
  ReviewStateStore,
  StartOutcome,
  StartRequest,
} from '#review-state/application/ports/review-state-store.port.ts';
import { InvalidLineageId } from '#review-state/domain/lineage-id/invalid-lineage-id/invalid-lineage-id.error.ts';
import { isValidLineageId } from '#review-state/domain/lineage-id/is-valid-lineage-id/is-valid-lineage-id.ts';
import { createRecord } from '#review-state/domain/review-state/create-record/create-record.ts';
import { decodeRecord } from '#review-state/domain/review-state/decode-record/decode-record.ts';
import { encodeRecord } from '#review-state/domain/review-state/encode-record/encode-record.ts';
import { legalTransition } from '#review-state/domain/review-state/legal-transition/legal-transition.ts';
import { ACTIVE_STATUSES, REVIEW_STATE_SCHEMA } from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReviewRecord, ReviewState } from '#review-state/domain/review-state/review-state.model.ts';
import { sameBinding } from '#review-state/domain/review-state/same-binding/same-binding.ts';
import { sameFrozenReviewer } from '#review-state/domain/review-state/same-frozen-reviewer/same-frozen-reviewer.ts';
import { ReviewStateCorrupt } from '#review-state/domain/review-state-corrupt/review-state-corrupt.error.ts';
import { ReviewStateImmutable } from '#review-state/domain/review-state-immutable/review-state-immutable.error.ts';
import { ReviewStateTransitionIllegal } from '#review-state/domain/review-state-transition-illegal/review-state-transition-illegal.error.ts';
import { createSuccessor } from '#review-state/infrastructure/local-review-state-store/create-successor/create-successor.ts';
import { discardLineage } from '#review-state/infrastructure/local-review-state-store/discard-lineage/discard-lineage.ts';
import type { LocalReviewStateStoreOptions } from '#review-state/infrastructure/local-review-state-store/local-review-state-store.model.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { isDefined } from '#shared/domain/is-defined/is-defined.ts';

const RECORD_FILE = 'review-state.json';

const isActive = (state: ReviewState): boolean => ACTIVE_STATUSES.some((status) => status === state.status);

const loadRecord = async (fs: RepositoryFs, versionDir: string, lineage: string): Promise<ReviewRecord | undefined> => {
  if (!isValidLineageId(lineage)) {
    return undefined;
  }
  const bytes = await fs.readFileIfExists(join(versionDir, lineage, RECORD_FILE));
  if (bytes === undefined) {
    return undefined;
  }
  const decoded = decodeRecord(bytes);
  if (decoded === undefined) {
    throw new ReviewStateCorrupt(lineage);
  }
  return decoded;
};

const persistRecord = async (fs: RepositoryFs, versionDir: string, state: ReviewState): Promise<ReviewRecord> => {
  const record = createRecord(state);
  await fs.mkdir(join(versionDir, state.lineage));
  await fs.writeFileAtomic(join(versionDir, state.lineage, RECORD_FILE), encodeRecord(record));
  return record;
};

const listLineages = async (fs: RepositoryFs, versionDir: string): Promise<ReadonlyArray<string>> =>
  (await fs.lstat(versionDir)) === undefined ? [] : (await fs.readdir(versionDir)).filter(isValidLineageId);

export const createLocalReviewStateStore = ({
  fs,
  lock,
  reviewTransactionsDir,
  clock,
}: LocalReviewStateStoreOptions): ReviewStateStore => {
  const versionDir = join(reviewTransactionsDir, 'v2');
  const load = (lineage: string): Promise<ReviewRecord | undefined> => loadRecord(fs, versionDir, lineage);

  const loadAll = async (): Promise<ReadonlyArray<ReviewRecord>> =>
    (await Promise.all((await listLineages(fs, versionDir)).map(load))).filter(isDefined);

  const findActive = async (input: { worktree: string; targetIdentity: string }): Promise<ReviewRecord | undefined> => {
    const records = await loadAll();
    return records.find(
      ({ state }) =>
        isActive(state) && state.worktree === input.worktree && state.target.identity === input.targetIdentity,
    );
  };

  const startUnderLock = async (request: StartRequest): Promise<StartOutcome> => {
    if (!isValidLineageId(request.lineage)) {
      throw new InvalidLineageId(request.lineage);
    }
    const state: ReviewState = { ...request, schema: REVIEW_STATE_SCHEMA, createdAt: clock.now().toISOString() };
    const existing = await load(request.lineage);
    if (existing !== undefined) {
      return sameBinding(existing.state, state)
        ? { kind: 'replayed', record: existing }
        : { kind: 'occupied', lineage: request.lineage };
    }
    const active = await findActive({ worktree: request.worktree, targetIdentity: request.target.identity });
    if (active !== undefined) {
      return { kind: 'occupied', lineage: active.state.lineage };
    }
    return { kind: 'created', record: await persistRecord(fs, versionDir, state) };
  };

  const replaceUnderLock = async (
    lineage: string,
    expectedRevision: string,
    next: ReviewState,
  ): Promise<ReplaceOutcome> => {
    const current = await load(lineage);
    if (current === undefined) {
      return { kind: 'missing' };
    }
    if (current.revision !== expectedRevision) {
      return { kind: 'stale', revision: current.revision };
    }
    const isImmutable =
      sameBinding(current.state, next) &&
      sameFrozenReviewer(current.state, next) &&
      current.state.createdAt === next.createdAt;
    if (!isImmutable) {
      throw new ReviewStateImmutable(lineage);
    }
    if (!legalTransition(current.state.status, next.status)) {
      throw new ReviewStateTransitionIllegal(lineage, current.state.status, next.status);
    }
    return { kind: 'replaced', record: await persistRecord(fs, versionDir, next) };
  };

  return {
    createOrReplayStart: (request) => lock.withLock(() => startUnderLock(request)),
    createSuccessor: (request, expectedRevision) =>
      lock.withLock(() => createSuccessor({ load, loadAll, start: startUnderLock }, request, expectedRevision)),
    read: load,
    findActive,
    replace: (lineage, expectedRevision, next) =>
      lock.withLock(() => replaceUnderLock(lineage, expectedRevision, next)),
    discard: (lineage, expectedRevision, beforeRemoval) =>
      lock.withLock(() => discardLineage({ fs, versionDir, load }, lineage, expectedRevision, beforeRemoval)),
  };
};
