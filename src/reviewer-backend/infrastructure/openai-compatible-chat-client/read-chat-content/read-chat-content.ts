import {
  CHOICES_KEY,
  CONTENT_KEY,
  MESSAGE_KEY,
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

const firstMessageContent = (parsed: unknown): unknown => {
  const choices = isRecord(parsed) ? parsed[CHOICES_KEY] : undefined;
  const choice = Array.isArray(choices) ? choices[0] : undefined;
  const message = isRecord(choice) ? choice[MESSAGE_KEY] : undefined;
  return isRecord(message) ? message[CONTENT_KEY] : undefined;
};

export const readChatContent = (bodyText: string): ChatContentReading => {
  const content = firstMessageContent(parseJson(bodyText));
  if (typeof content !== 'string') {
    return MALFORMED;
  }
  return content.trim() === '' ? { kind: 'failed', reason: 'response_empty' } : { kind: 'completed', content };
};
