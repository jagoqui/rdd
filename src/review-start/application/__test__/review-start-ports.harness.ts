import type { CollectPlanView } from '#review-start/application/ports/collect-planner.port.ts';
import type { ConsentComposeInput, ConsentPrompt } from '#review-start/application/ports/consent-composer.port.ts';
import type { ReviewStartPorts } from '#review-start/application/ports/review-start-ports.port.ts';
import type {
  StartAssessment,
  StartAssessmentInput,
  StartAssessmentOutcome,
} from '#review-start/application/ports/start-assessor.port.ts';
import type { StartBackendDecision } from '#review-start/application/ports/start-backend-gate.port.ts';
import type { StartBudgetDecision } from '#review-start/application/ports/start-budget-gate.port.ts';
import type { StartModeDecision, StartModeOperation } from '#review-start/application/ports/start-mode-gate.port.ts';
import type {
  StartRecordOutcome,
  StartRecordRequest,
} from '#review-start/application/ports/start-record-store.port.ts';
import type {
  ReviewedTarget,
  StartRecord,
  StartRecordState,
  StartReviewerBackend,
} from '#review-start/domain/start-result/start-record.model.ts';

export const IDENTITY = `sha256:${'c'.repeat(64)}`;
export const REVISION = `sha256:${'e'.repeat(64)}`;
export const LINEAGE = 'review-0123456789abcdef';
export const TOKEN = 'f'.repeat(64);

export const createReviewerBackend = (): StartReviewerBackend => ({
  baseUrl: 'https://api.example.com/v1',
  temperature: 0,
  roles: { lens: { model: 'a' }, refuter: { model: 'b' }, validator: { model: 'c', reasoningEffort: 'high' } },
});

export const createAssessment = (overrides: Partial<StartAssessment> = {}): StartAssessment => ({
  risk: 'medium',
  reasons: [{ code: 'executable_change', path: 'src/a.ts' }],
  changedPaths: 2,
  changedLines: 10,
  candidate: {
    kind: 'current-changes',
    baseTree: 'a'.repeat(40),
    candidateTree: 'b'.repeat(40),
    identity: IDENTITY,
    pathsDigest: `sha256:${'d'.repeat(64)}`,
  },
  consumed: false,
  ...overrides,
});

export const createRecordState = (overrides: Partial<StartRecordState> = {}): StartRecordState => ({
  lineage: LINEAGE,
  status: 'reviewing',
  worktree: '/repo',
  target: createAssessment().candidate,
  tier: 'medium',
  lenses: ['reliability'],
  correctionBudget: 5,
  changedLines: 10,
  consentChannel: 'relay',
  ...overrides,
});

export const createRecord = (overrides: Partial<StartRecordState> = {}): StartRecord => ({
  revision: REVISION,
  state: createRecordState(overrides),
});

export const createReviewStartPortsMock = () =>
  ({
    worktree: '/repo',
    assessor: {
      assess: vi.fn(
        async (_input: StartAssessmentInput): Promise<StartAssessmentOutcome> => ({
          kind: 'assessed',
          assessment: createAssessment(),
        }),
      ),
    },
    records: {
      lineageFor: vi.fn((_input: { worktree: string; targetIdentity: string }): string => LINEAGE),
      createOrReplayStart: vi.fn(
        async (_request: StartRecordRequest): Promise<StartRecordOutcome> => ({
          kind: 'created',
          record: createRecord(),
        }),
      ),
      read: vi.fn(async (_lineage: string): Promise<StartRecord | undefined> => createRecord()),
    },
    mode: {
      authorize: vi.fn(async (_operation: StartModeOperation): Promise<StartModeDecision> => ({ allowed: true })),
    },
    consent: {
      compose: vi.fn(
        (_input: ConsentComposeInput): ConsentPrompt => ({
          schema: 'rdd.review-integration.consent/v3',
          action: 'consent_required',
        }),
      ),
    },
    backend: {
      resolve: vi.fn(async (): Promise<StartBackendDecision> => ({ kind: 'ready', backend: createReviewerBackend() })),
    },
    budget: {
      check: vi.fn(async (_target: ReviewedTarget): Promise<StartBudgetDecision> => ({ kind: 'within' })),
    },
    collect: { plan: vi.fn(async (_lineage: string): Promise<CollectPlanView | undefined> => undefined) },
    tokens: { next: vi.fn((): string => TOKEN) },
  }) satisfies ReviewStartPorts;
