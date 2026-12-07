import { buildChatRequest } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/build-chat-request/build-chat-request.ts';
import { REASONING_EFFORT_KEY } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.constants.ts';

const call = {
  baseUrl: 'https://api.example.com/v1',
  apiKey: 'sk-secret',
  model: 'model-a',
  temperature: 0,
  prompt: 'Review "this"\nplease',
  timeoutMs: 1000,
};

describe('buildChatRequest', () => {
  it('targets <baseUrl>/chat/completions', () => {
    expect(buildChatRequest(call).url).toBe('https://api.example.com/v1/chat/completions');
  });

  it('does not double the slash of a base url that ends with one', () => {
    expect(buildChatRequest({ ...call, baseUrl: 'http://127.0.0.1:11434/v1//' }).url).toBe(
      'http://127.0.0.1:11434/v1/chat/completions',
    );
  });

  it('sends JSON with a Bearer credential and nothing else', () => {
    expect(buildChatRequest(call).headers).toEqual({
      'content-type': 'application/json',
      authorization: 'Bearer sk-secret',
    });
  });

  it('serializes the body as a string', () => {
    expect(typeof buildChatRequest(call).body).toBe('string');
  });

  it('carries the model, the temperature and one user message with the prompt verbatim', () => {
    expect(JSON.parse(buildChatRequest(call).body)).toEqual({
      model: 'model-a',
      messages: [{ role: 'user', content: 'Review "this"\nplease' }],
      temperature: 0,
    });
  });

  it('sends exactly one message and it is a user message', () => {
    const { messages } = JSON.parse(buildChatRequest(call).body);

    expect(messages).toHaveLength(1);
    expect(messages.map((message: { role: string }) => message.role)).toEqual(['user']);
  });

  it('has no system message, tools, tool choice, functions, history or stream', () => {
    const keys = Object.keys(JSON.parse(buildChatRequest(call).body)).sort();

    expect(keys).toEqual(['messages', 'model', 'temperature']);
    expect(buildChatRequest(call).body).not.toMatch(/system|tools|tool_choice|functions|stream/u);
  });

  it('adds reasoning_effort only when it is provided', () => {
    expect(JSON.parse(buildChatRequest({ ...call, reasoningEffort: 'high' }).body)).toEqual({
      model: 'model-a',
      messages: [{ role: 'user', content: 'Review "this"\nplease' }],
      temperature: 0,
      [REASONING_EFFORT_KEY]: 'high',
    });
    expect(buildChatRequest(call).body).not.toContain(REASONING_EFFORT_KEY);
  });

  it('keeps the credential out of the body', () => {
    expect(buildChatRequest(call).body).not.toContain('sk-secret');
  });
});
