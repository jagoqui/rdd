import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';

export type CredentialSaveFailure = 'unsupported_platform' | 'keychain_unavailable' | 'secret_not_storable';

export type CredentialSaveOutcome =
  | { readonly kind: 'saved' }
  | { readonly kind: 'failed'; readonly reason: CredentialSaveFailure };

// A durable place for the reviewer key: it reads back as the key and saves a new one. Outcomes never carry the secret.
export interface ReviewerCredentialStore extends ReviewerCredentials {
  readonly save: (secret: string) => Promise<CredentialSaveOutcome>;
}
