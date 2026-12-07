import { readChatContent } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/read-chat-content/read-chat-content.ts';

const bodyWith = (content: unknown): string => JSON.stringify({ choices: [{ message: { content } }] });

describe('readChatContent', () => {
  it('returns choices[0].message.content as completed', () => {
    expect(readChatContent(bodyWith('hello'))).toEqual({ kind: 'completed', content: 'hello' });
  });

  it('returns the content verbatim, without trimming or parsing it', () => {
    const content = ' \n{"verdict":"x"}\n\t';

    expect(readChatContent(bodyWith(content))).toEqual({ kind: 'completed', content });
  });

  it('reads only the first choice', () => {
    const body = JSON.stringify({ choices: [{ message: { content: 'first' } }, { message: { content: 'second' } }] });

    expect(readChatContent(body)).toEqual({ kind: 'completed', content: 'first' });
  });

  it.each(['', '   ', '\n\t', '   '])('reports response_empty for the content %j', (content) => {
    expect(readChatContent(bodyWith(content))).toEqual({ kind: 'failed', reason: 'response_empty' });
  });

  it.each([
    ['empty text', ''],
    ['invalid JSON', '{"choices":'],
    ['a JSON null', 'null'],
    ['a JSON string', '"text"'],
    ['a JSON array', '[]'],
    ['an object without choices', '{}'],
    ['choices that is not an array', '{"choices":{}}'],
    ['empty choices', '{"choices":[]}'],
    ['a null first choice', '{"choices":[null]}'],
    ['a first choice that is an array', '{"choices":[[]]}'],
    ['a first choice without message', '{"choices":[{}]}'],
    ['a null message', '{"choices":[{"message":null}]}'],
    ['a message that is an array', '{"choices":[{"message":[]}]}'],
    ['a message without content', '{"choices":[{"message":{}}]}'],
    ['null content', bodyWith(null)],
    ['numeric content', bodyWith(7)],
    ['array content', bodyWith([{ type: 'text', text: 'x' }])],
  ])('reports response_malformed for %s', (_label, body) => {
    expect(readChatContent(body)).toEqual({ kind: 'failed', reason: 'response_malformed' });
  });
});
