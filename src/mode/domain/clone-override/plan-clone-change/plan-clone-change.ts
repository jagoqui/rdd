import { MAX_GENERATION } from '#mode/domain/clone-override/clone-override.constants.ts';
import type {
  CloneChangePlan,
  CloneChangeRefusal,
  CloneChangeRequest,
  CloneHead,
  OverrideMode,
} from '#mode/domain/clone-override/clone-override.model.ts';
import { createOverrideRecord } from '#mode/domain/clone-override/create-override-record/create-override-record.ts';

type RepositoryHead = Exclude<CloneHead, { readonly kind: 'no-repository' }>;

const refuse = (reason: CloneChangeRefusal): CloneChangePlan => ({ kind: 'refuse', reason });

const currentRevision = (head: RepositoryHead): string => (head.kind === 'record' ? head.record.revision : '');

const headGeneration = (head: RepositoryHead): number => {
  if (head.kind === 'empty') {
    return 0;
  }
  return head.kind === 'record' ? head.record.generation : head.generation;
};

const alreadyDecided = (head: RepositoryHead, mode: OverrideMode): boolean => {
  if (head.kind === 'record') {
    return head.record.mode === mode;
  }
  return head.kind === 'empty' && mode === 'inherit';
};

export const planCloneChange = (request: CloneChangeRequest): CloneChangePlan => {
  const { head, mode, globalIsOff, recordedAt } = request;
  if (head.kind === 'no-repository') {
    return refuse('clone_mode_unavailable');
  }
  const current = currentRevision(head);
  if ((request.expectedRevision ?? current).trim() !== current) {
    return refuse('clone_mode_revision_mismatch');
  }
  if (mode === 'inherit' && globalIsOff) {
    return refuse('rdd_disabled');
  }
  if (alreadyDecided(head, mode)) {
    return { kind: 'keep' };
  }
  const generation = headGeneration(head) + 1;
  if (generation > MAX_GENERATION) {
    return refuse('clone_mode_generation_exhausted');
  }
  const previous = current === '' ? {} : { previousRevision: current };
  return { kind: 'publish', record: createOverrideRecord({ generation, ...previous, mode }, recordedAt) };
};
