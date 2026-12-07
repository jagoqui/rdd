import { callTool } from '#mcp-server/application/call-tool/call-tool.use-case.ts';

describe('callTool', () => {
  it('runs the command of the tool and wraps the outcome', async () => {
    const run = vi.fn().mockResolvedValue({ isError: false, body: { schema: 'x/v1' } });

    const result = await callTool(run, { tool: 'review_mode_status' });

    expect(run).toHaveBeenCalledWith(['mode', 'status']);
    expect(result).toEqual({
      content: [{ type: 'text', text: '{"schema":"x/v1"}' }],
      structuredContent: { schema: 'x/v1' },
      isError: false,
    });
  });

  it('returns a failure envelope as an error result', async () => {
    const run = vi.fn().mockResolvedValue({ isError: true, body: { code: 'flag_forbidden' } });

    const result = await callTool(run, { tool: 'review', input: { command: ['status', '--cwd=/x'] } });

    expect(run).toHaveBeenCalledWith(['status', '--cwd=/x']);
    expect(result.isError).toBe(true);
    expect(result.structuredContent).toEqual({ code: 'flag_forbidden' });
  });
});
