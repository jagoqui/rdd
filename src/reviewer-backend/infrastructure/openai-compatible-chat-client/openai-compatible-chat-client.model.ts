import type {
  ReviewerChatFailure,
  ReviewerChatUsage,
} from '#reviewer-backend/application/ports/reviewer-chat-client.port.ts';

export interface OpenAiCompatibleChatClientOptions {
  readonly fetch: typeof fetch;
  readonly maxResponseBytes?: number;
}

export interface ChatRequest {
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}

export type ChatContentReading =
  | { readonly kind: 'completed'; readonly content: string; readonly usage?: ReviewerChatUsage }
  | { readonly kind: 'failed'; readonly reason: Extract<ReviewerChatFailure, 'response_malformed' | 'response_empty'> };

export type HttpStatusFailure = Extract<
  ReviewerChatFailure,
  'unauthorized' | 'rate_limited' | 'server_error' | 'rejected'
>;

export type LimitedBodyReading =
  | { readonly kind: 'read'; readonly text: string }
  | { readonly kind: 'failed'; readonly reason: Extract<ReviewerChatFailure, 'response_too_large'> };
