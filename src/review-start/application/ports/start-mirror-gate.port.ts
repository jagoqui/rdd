export type StartMirrorDecision = { readonly kind: 'fresh' } | { readonly kind: 'stale'; readonly reason: string };

// Present only when the candidate is read from a gateway mirror. A stale mirror stops START before anything is frozen.
export interface StartMirrorGate {
  readonly ensureFresh: () => Promise<StartMirrorDecision>;
}
