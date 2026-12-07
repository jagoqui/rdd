import type {
  ReviewerChatClient,
  ReviewerChatOutcome,
} from '#reviewer-backend/application/ports/reviewer-chat-client.port.ts';
import { buildChatRequest } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/build-chat-request/build-chat-request.ts';
import { classifyHttpStatus } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/classify-http-status/classify-http-status.ts';
import { DEFAULT_MAX_RESPONSE_BYTES } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.constants.ts';
import type { OpenAiCompatibleChatClientOptions } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.model.ts';
import { readChatContent } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/read-chat-content/read-chat-content.ts';
import { readLimitedBody } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/read-limited-body/read-limited-body.ts';

const REDIRECT_FLOOR = 300;
const REDIRECT_CEILING = 399;
const OPAQUE_REDIRECT = 'opaqueredirect';
const ABORT_ERROR_NAMES: ReadonlyArray<string> = ['TimeoutError', 'AbortError'];

const isRedirect = (response: Response): boolean =>
  response.type === OPAQUE_REDIRECT || (response.status >= REDIRECT_FLOOR && response.status <= REDIRECT_CEILING);

const isAbort = (error: unknown): boolean => error instanceof Error && ABORT_ERROR_NAMES.includes(error.name);

const outcomeOf = async (response: Response, maxBytes: number): Promise<ReviewerChatOutcome> => {
  if (isRedirect(response)) {
    await response.body?.cancel();
    return { kind: 'failed', reason: 'redirected' };
  }
  if (!response.ok) {
    await response.body?.cancel();
    return { kind: 'failed', reason: classifyHttpStatus(response.status) };
  }
  const body = await readLimitedBody(response, maxBytes);
  return body.kind === 'read' ? readChatContent(body.text) : body;
};

export const createOpenAiCompatibleChatClient = ({
  fetch: fetchImpl,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES,
}: OpenAiCompatibleChatClientOptions): ReviewerChatClient => ({
  complete: async (call) => {
    try {
      const request = buildChatRequest(call);
      const response = await fetchImpl(request.url, {
        method: 'POST',
        headers: request.headers,
        body: request.body,
        redirect: 'manual',
        signal: AbortSignal.timeout(call.timeoutMs),
      });
      return await outcomeOf(response, maxResponseBytes);
    } catch (error) {
      return { kind: 'failed', reason: isAbort(error) ? 'timeout' : 'network' };
    }
  },
});
