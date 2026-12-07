import type { LimitedBodyReading } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.model.ts';

export const readLimitedBody = async (response: Response, maxBytes: number): Promise<LimitedBodyReading> => {
  if (response.body === null) {
    return { kind: 'read', text: '' };
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      return { kind: 'read', text: text + decoder.decode() };
    }
    received += value.byteLength;
    if (received > maxBytes) {
      await reader.cancel();
      return { kind: 'failed', reason: 'response_too_large' };
    }
    text += decoder.decode(value, { stream: true });
  }
};
