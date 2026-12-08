import type { HeadTarget } from '#snapshot/domain/head/head-target.model.ts';

const OID = /^[0-9a-f]{40}$/;
const PER_WORKTREE_REF = /^refs\/(worktree|bisect|rewritten)\//;
const SYMBOLIC_PREFIX = 'ref:';

// git refs.c: pseudo refs and refs/{worktree,bisect,rewritten}/ live in the per-worktree git dir.
export const parseHead = (text: string): HeadTarget => {
  const trimmed = text.trim();
  if (!trimmed.startsWith(SYMBOLIC_PREFIX)) {
    return OID.test(trimmed) ? { kind: 'commit', oid: trimmed } : { kind: 'unknown' };
  }
  const ref = trimmed.slice(SYMBOLIC_PREFIX.length).trim();
  return { kind: 'ref', ref, perWorktree: !ref.startsWith('refs/') || PER_WORKTREE_REF.test(ref) };
};
