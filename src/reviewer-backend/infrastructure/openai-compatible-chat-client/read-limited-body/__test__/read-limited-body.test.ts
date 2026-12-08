import { readLimitedBody } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/read-limited-body/read-limited-body.ts';

const encoder = new TextEncoder();

const responseOf = (chunks: ReadonlyArray<Uint8Array>): Response =>
  new Response(
    new ReadableStream<Uint8Array>({
      start: (controller) => {
        for (const chunk of chunks) {
          controller.enqueue(chunk);
        }
        controller.close();
      },
    }),
  );

describe('readLimitedBody', () => {
  it('reads a body under the cap as text', async () => {
    await expect(
      readLimitedBody(responseOf([encoder.encode('hello '), encoder.encode('world')]), 100),
    ).resolves.toEqual({
      kind: 'read',
      text: 'hello world',
    });
  });

  it('accepts a body of exactly the cap', async () => {
    await expect(readLimitedBody(responseOf([encoder.encode('12345')]), 5)).resolves.toEqual({
      kind: 'read',
      text: '12345',
    });
  });

  it('decodes a multi-byte character split across chunks', async () => {
    const bytes = encoder.encode('aé€');

    await expect(
      readLimitedBody(responseOf([bytes.slice(0, 2), bytes.slice(2, 4), bytes.slice(4)]), 100),
    ).resolves.toEqual({ kind: 'read', text: 'aé€' });
  });

  it('reads an empty body as empty text', async () => {
    await expect(readLimitedBody(new Response(null), 10)).resolves.toEqual({ kind: 'read', text: '' });
  });

  it('reports response_too_large when the cap is exceeded', async () => {
    await expect(readLimitedBody(responseOf([encoder.encode('123456')]), 5)).resolves.toEqual({
      kind: 'failed',
      reason: 'response_too_large',
    });
  });

  it('stops reading and cancels the stream once the cap is exceeded', async () => {
    let pulls = 0;
    const cancel = vi.fn();
    const stream = new ReadableStream<Uint8Array>(
      {
        pull: (controller) => {
          pulls += 1;
          controller.enqueue(new Uint8Array(4));
        },
        cancel,
      },
      { highWaterMark: 0 },
    );

    await expect(readLimitedBody(new Response(stream), 10)).resolves.toEqual({
      kind: 'failed',
      reason: 'response_too_large',
    });
    expect(pulls).toBe(3);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('lets a stream failure reject', async () => {
    const stream = new ReadableStream<Uint8Array>({
      start: (controller) => controller.error(new Error('reset')),
    });

    await expect(readLimitedBody(new Response(stream), 10)).rejects.toThrow('reset');
  });
});
