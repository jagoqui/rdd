export type KeySaveOutcome =
  | { readonly kind: 'saved' }
  | {
      readonly kind: 'failed';
      readonly reason: 'unsupported_platform' | 'keychain_unavailable' | 'secret_not_storable';
    };

// Where the connection page puts the key the human typed. Outcomes never carry the key.
export interface ReviewerKeySaver {
  readonly save: (secret: string) => Promise<KeySaveOutcome>;
}
