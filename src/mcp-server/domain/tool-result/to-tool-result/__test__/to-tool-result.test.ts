import { toToolResult } from '#mcp-server/domain/tool-result/to-tool-result/to-tool-result.ts';

describe('toToolResult', () => {
  it('carries the typed body as text and as structured content', () => {
    const body = { schema: 'rdd.rdd-mode-status/v1', enabled: true };

    expect(toToolResult({ isError: false, body })).toEqual({
      content: [{ type: 'text', text: JSON.stringify(body) }],
      structuredContent: body,
      isError: false,
    });
  });

  it('keeps the error flag of a failure envelope', () => {
    expect(toToolResult({ isError: true, body: { code: 'verb_unknown' } })).toMatchObject({ isError: true });
  });
});
