import type { IncomingMessage } from 'node:http';

// The whole request body as text, or undefined once it passes the limit; reading stops at the limit.
export const readLimitedText = (request: IncomingMessage, limitBytes: number): Promise<string | undefined> =>
  new Promise((resolve) => {
    const chunks: Array<Buffer> = [];
    let received = 0;
    request.on('data', (chunk: Buffer) => {
      received += chunk.length;
      if (received > limitBytes) {
        request.removeAllListeners('data');
        resolve(undefined);
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', () => resolve(undefined));
  });
