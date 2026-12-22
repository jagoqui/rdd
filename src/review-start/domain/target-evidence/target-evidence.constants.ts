export const TARGET_EVIDENCE_VERSION = 'v1';
// A staged candidate can share trees and paths with a workspace one, so it carries its own version.
export const STAGED_TARGET_EVIDENCE_VERSION = 'v2';

export const TARGET_EVIDENCE_TREE_PATTERN = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/u;

export const TARGET_EVIDENCE_DIGEST_PATTERN = /^sha256:[0-9a-f]{64}$/u;
