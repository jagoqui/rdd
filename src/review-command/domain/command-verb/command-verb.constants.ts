import type { VerbSpec } from '#review-command/domain/command-verb/command-verb.model.ts';

export const OPERATION_PREFIX = 'review.';

export const FORBIDDEN_FLAGS: ReadonlyArray<string> = ['cwd'];

// A repository the server allows by name (--allow-root): the verb then runs against it instead of the workspace.
const REPOSITORY = 'repository';
const BINDING = ['lineage', 'target', 'expected-revision', 'agent', REPOSITORY];
const LENS_SLOT = [...BINDING, 'lens', 'order', 'subject-hash'];
const CANDIDATE = [
  REPOSITORY,
  'contract',
  'contract-digest',
  'agent',
  'target-evidence',
  'base-ref',
  'projection',
  'focus',
  'lenses',
  'lenses-reason',
  'escalate-item',
  'escalate-reason',
  'locale',
  'untracked-scope',
  'expected-untracked-inventory',
  'intended-untracked-selection',
];
const UNTRACKED_REPEATABLE = ['intended-untracked'];

export const VERB_SPECS = {
  mode: { positional: 'action', value: ['action', 'scope', 'expected-revision', REPOSITORY], boolean: [] },
  capabilities: { value: ['contract', 'agent'], boolean: [] },
  assess: {
    value: [
      REPOSITORY,
      'base-ref',
      'escalate-item',
      'escalate-reason',
      'agent',
      'untracked-scope',
      'expected-untracked-inventory',
      'intended-untracked-selection',
    ],
    boolean: ['committed-only', 'json'],
    repeatable: UNTRACKED_REPEATABLE,
  },
  status: {
    value: [...CANDIDATE, 'lineage', 'revision', 'target'],
    boolean: ['committed-only', 'workspace-overlay', 'next-transition', 'json'],
    repeatable: UNTRACKED_REPEATABLE,
  },
  start: {
    value: [...CANDIDATE, 'target', 'consent'],
    boolean: ['committed-only', 'workspace-overlay', 'json'],
    repeatable: UNTRACKED_REPEATABLE,
  },
  'capture-result': { value: LENS_SLOT, boolean: [] },
  'capture-refuter': { value: BINDING, boolean: [] },
  'capture-correction-plan': { value: [...BINDING, 'request-hash', 'correction-lines'], boolean: [] },
  'capture-validation': { value: [...BINDING, 'request-hash'], boolean: [] },
  'capture-unachievable': { value: [...LENS_SLOT, 'reason', 'detail'], boolean: ['withdraw'] },
  'acknowledge-approved': { value: [...BINDING, 'token'], boolean: [] },
  validate: { value: ['gate', 'agent', REPOSITORY], boolean: ['json'] },
  invalidate: { value: ['lineage', 'expected-revision', 'reason', REPOSITORY], boolean: [] },
  abandon: {
    value: ['lineage', 'expected-revision', 'reason', 'actor', 'maintainer-authorization', REPOSITORY],
    boolean: [],
  },
  'inspect-authority': { value: [REPOSITORY], boolean: [] },
  'list-repositories': { value: [], boolean: [] },
  reclaim: { value: ['lineage', 'reason', 'actor', REPOSITORY], boolean: [] },
  'reopen-results': {
    value: [
      'lineage',
      'expected-revision',
      'target',
      'reason',
      'actor',
      'maintainer-authorization',
      'quarantine-lens',
      REPOSITORY,
    ],
    boolean: ['prepare'],
    repeatable: ['quarantine-lens'],
  },
  repair: {
    value: ['lineage', 'actor', 'reason', 'plan-digest', 'inventory-revision', 'maintainer-authorization', REPOSITORY],
    boolean: ['preflight'],
  },
  recover: {
    value: [
      ...CANDIDATE,
      'predecessor-lineage',
      'successor-lineage',
      'disposition',
      'expected-predecessor-revision',
      'actor',
      'reason',
      'maintainer-authorization',
    ],
    boolean: ['preflight', 'committed-only', 'workspace-overlay'],
    repeatable: UNTRACKED_REPEATABLE,
  },
  schema: { value: ['name'], boolean: [] },
} as const satisfies Record<string, VerbSpec>;

export const VERB_NAMES = Object.keys(VERB_SPECS).filter((name): name is keyof typeof VERB_SPECS =>
  Object.hasOwn(VERB_SPECS, name),
);

export const UNSUPPORTED_VERBS: ReadonlyArray<string> = ['store-reset', 'stop-hook', 'opencode-transport', 'sync'];
