export interface CommandOutcome {
  readonly isError: boolean;
  readonly body: object;
}

export interface ToolResult {
  readonly content: Array<{ readonly type: 'text'; readonly text: string }>;
  readonly structuredContent: Record<string, unknown>;
  readonly isError: boolean;
}
