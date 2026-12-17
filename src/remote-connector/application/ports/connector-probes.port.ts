// The two shapes of the gateway session that live in the `mirror` capability, declared again here because capabilities
// do not import each other. They are structurally identical: `main.ts` hands the result to `ServerFacts`, and the
// compiler refuses the assignment when they drift apart.
export type ConnectorMirrorStatus = { readonly state: 'fresh' } | { readonly state: 'stale' };

export interface ConnectorGateway {
  readonly status: () => Promise<ConnectorMirrorStatus>;
  readonly requestSync: () => Promise<void>;
}

export interface ConnectorProbe {
  readonly isActive: () => Promise<boolean>;
}
