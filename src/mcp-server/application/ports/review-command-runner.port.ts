import type { CommandOutcome } from '#mcp-server/domain/tool-result/tool-result.model.ts';

export type ReviewCommandRunner = (command: ReadonlyArray<string>) => Promise<CommandOutcome>;
