import type { ReviewerChatUsage } from '#reviewer-backend/application/ports/reviewer-chat-client.port.ts';
import {
  CHOICES_KEY,
  COMPLETION_TOKENS_KEY,
  CONTENT_KEY,
  MESSAGE_KEY,
  PROMPT_TOKENS_KEY,
  USAGE_KEY,
} from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.constants.ts';
import type { ChatContentReading } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.model.ts';

const MALFORMED: ChatContentReading = { kind: 'failed', reason: 'response_malformed' };

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const firstMessageContent = (root: Readonly<Record<string, unknown>>): unknown => {
  const choices = root[CHOICES_KEY];
  const choice = Array.isArray(choices) ? choices[0] : undefined;
  const message = isRecord(choice) ? choice[MESSAGE_KEY] : undefined;
  return isRecord(message) ? message[CONTENT_KEY] : undefined;
};

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;

// Usage is optional metadata: anything that is not two non-negative whole counts is treated as not reported.
const usageOf = (root: Readonly<Record<string, unknown>>): ReviewerChatUsage | undefined => {
  const usage = root[USAGE_KEY];
  if (!isRecord(usage)) {
    return undefined;
  }
  const input = usage[PROMPT_TOKENS_KEY];
  const output = usage[COMPLETION_TOKENS_KEY];
  return isCount(input) && isCount(output) ? { inputTokens: input, outputTokens: output } : undefined;
};

export const readChatContent = (bodyText: string): ChatContentReading => {
  const parsed = parseJson(bodyText);
  const root = isRecord(parsed) ? parsed : {};
  const content = firstMessageContent(root);
  if (typeof content !== 'string') {
    return MALFORMED;
  }
  if (content.trim() === '') {
    return { kind: 'failed', reason: 'response_empty' };
  }
  const usage = usageOf(root);
  return usage === undefined ? { kind: 'completed', content } : { kind: 'completed', content, usage };
};
