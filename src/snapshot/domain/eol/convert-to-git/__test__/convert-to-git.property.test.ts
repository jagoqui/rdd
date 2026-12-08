import fc from 'fast-check';

import { convertToGit } from '#snapshot/domain/eol/convert-to-git/convert-to-git.ts';

const lines = fc.array(fc.stringMatching(/^[a-z \r]{0,8}$/), { maxLength: 8 });
const noCrlfInIndex = async (): Promise<boolean> => false;

const convertsEveryCrlf = async (parts: Array<string>): Promise<void> => {
  const input = parts.join('\r\n');
  const output = await convertToGit(new TextEncoder().encode(input), 'text', noCrlfInIndex);

  expect(new TextDecoder().decode(output)).toBe(input.replaceAll('\r\n', '\n'));
};

const keepsBinaryData = async (data: Uint8Array): Promise<void> => {
  expect(await convertToGit(data, 'binary', noCrlfInIndex)).toBe(data);
};

describe('convertToGit properties', () => {
  it('turns every CRLF into LF for text and leaves everything else intact', async () => {
    await fc.assert(fc.asyncProperty(lines, convertsEveryCrlf));
  });

  it('never changes binary data', async () => {
    await fc.assert(fc.asyncProperty(fc.uint8Array(), keepsBinaryData));
  });
});
