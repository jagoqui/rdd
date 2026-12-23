import type { UntrackedRefusalReason } from '#snapshot/domain/untracked/untracked.model.ts';

// A working-tree shape the untracked inventory refuses by design: the operator changes the repository layout, not the tool.
export class UntrackedScopeRefusalError extends Error {
  readonly code = 'untracked_scope_undiscoverable';
  readonly reason: UntrackedRefusalReason;
  readonly path: string;

  constructor(reason: UntrackedRefusalReason, path: string, message: string) {
    super(message);
    this.name = 'UntrackedScopeRefusalError';
    this.reason = reason;
    this.path = path;
  }
}
