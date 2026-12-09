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

// What the backend says it counted; absent when it did not report usable numbers.
export interface ReviewerChatUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export type ReviewerChatOutcome =
  | { readonly kind: 'completed'; readonly content: string; readonly usage?: ReviewerChatUsage }
  | { readonly kind: 'failed'; readonly reason: ReviewerChatFailure };

export interface ReviewerChatClient {
  readonly complete: (call: ReviewerChatCall) => Promise<ReviewerChatOutcome>;
}
