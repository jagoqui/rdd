export interface ReviewerChatCall {
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly model: string;
  readonly reasoningEffort?: string;
  readonly temperature: number;
  readonly prompt: string;
  readonly timeoutMs: number;
}

export type ReviewerChatFailure =
  | 'timeout'
  | 'network'
  | 'unauthorized'
  | 'rate_limited'
  | 'rejected'
  | 'server_error'
  | 'redirected'
  | 'response_too_large'
  | 'response_malformed'
  | 'response_empty';

export type ReviewerChatOutcome =
  | { readonly kind: 'completed'; readonly content: string }
  | { readonly kind: 'failed'; readonly reason: ReviewerChatFailure };

export interface ReviewerChatClient {
  readonly complete: (call: ReviewerChatCall) => Promise<ReviewerChatOutcome>;
}
