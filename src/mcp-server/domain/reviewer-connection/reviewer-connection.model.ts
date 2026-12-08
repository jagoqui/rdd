export interface MissingCredentialStopBody {
  readonly action: 'stop';
  readonly reason_code: 'reviewer_backend_unavailable';
  readonly stop: Readonly<Record<string, unknown>>;
}
