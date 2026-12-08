export interface ReviewerCredentials {
  readonly apiKey: () => Promise<string | undefined>;
}
