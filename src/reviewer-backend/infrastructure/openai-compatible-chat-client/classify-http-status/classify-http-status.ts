import type { HttpStatusFailure } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.model.ts';

const UNAUTHORIZED_STATUSES: ReadonlyArray<number> = [401, 403];
const RATE_LIMITED_STATUS = 429;
const SERVER_ERROR_FLOOR = 500;
const SERVER_ERROR_CEILING = 599;

export const classifyHttpStatus = (status: number): HttpStatusFailure => {
  if (UNAUTHORIZED_STATUSES.includes(status)) {
    return 'unauthorized';
  }
  if (status === RATE_LIMITED_STATUS) {
    return 'rate_limited';
  }
  return status >= SERVER_ERROR_FLOOR && status <= SERVER_ERROR_CEILING ? 'server_error' : 'rejected';
};
