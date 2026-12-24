export const SNAPSHOT_DOMAIN = 'rdd.review-snapshot/v3';
export const STAGED_SNAPSHOT_DOMAIN = 'rdd.review-snapshot/v4';
// The overlay (a base tree plus the live worktree) has its own domain, so no other kind over the same trees can collide with it.
export const OVERLAY_SNAPSHOT_DOMAIN = 'rdd.review-snapshot/base-workspace-overlay/v2';
export const PATHS_DOMAIN = 'rdd.paths/v1';
export const CURRENT_CHANGES_KIND = 'current-changes';
export const BASE_DIFF_KIND = 'base-diff';
export const FIX_DIFF_KIND = 'fix-diff';
export const BASE_WORKSPACE_OVERLAY_KIND = 'base-workspace-overlay';
