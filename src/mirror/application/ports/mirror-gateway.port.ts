export type MirrorStatus = { readonly state: 'fresh' } | { readonly state: 'stale' };

// What the gateway tells the server about the session mirror. The wire protocol is gateway-owned (Q30); this is the
// shape RDD needs from it.
export interface MirrorGateway {
  readonly status: () => Promise<MirrorStatus>;
  readonly requestSync: () => Promise<void>;
}
