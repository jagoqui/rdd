import type { ReviewerChatCall } from '#reviewer-backend/application/ports/reviewer-chat-client.port.ts';
import {
  AUTHORIZATION_HEADER,
  BEARER_PREFIX,
  CHAT_COMPLETIONS_PATH,
  CONTENT_TYPE_HEADER,
  JSON_CONTENT_TYPE,
  REASONING_EFFORT_KEY,
  USER_ROLE,
} from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.constants.ts';
import type { ChatRequest } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.model.ts';

const TRAILING_SLASHES = /\/+$/u;

export const buildChatRequest = (call: ReviewerChatCall): ChatRequest => {
  const body = {
    model: call.model,
    messages: [{ role: USER_ROLE, content: call.prompt }],
    temperature: call.temperature,
    ...(call.reasoningEffort === undefined ? {} : { [REASONING_EFFORT_KEY]: call.reasoningEffort }),
  };
  return {
    url: `${call.baseUrl.replace(TRAILING_SLASHES, '')}${CHAT_COMPLETIONS_PATH}`,
    headers: {
      [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE,
      [AUTHORIZATION_HEADER]: `${BEARER_PREFIX}${call.apiKey}`,
    },
    body: JSON.stringify(body),
  };
};
