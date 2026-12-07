import { classifyHttpStatus } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/classify-http-status/classify-http-status.ts';

describe('classifyHttpStatus', () => {
  it.each([401, 403])('maps %d to unauthorized', (status) => {
    expect(classifyHttpStatus(status)).toBe('unauthorized');
  });

  it('maps 429 to rate_limited', () => {
    expect(classifyHttpStatus(429)).toBe('rate_limited');
  });

  it.each([500, 502, 503, 599])('maps %d to server_error', (status) => {
    expect(classifyHttpStatus(status)).toBe('server_error');
  });

  it.each([400, 404, 408, 418, 422, 499, 100, 199, 300, 304, 600, 0, -1])('maps %d to rejected', (status) => {
    expect(classifyHttpStatus(status)).toBe('rejected');
  });
});
