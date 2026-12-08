import type { AssessToolInput, ToolCall } from '#mcp-server/domain/tool-command/tool-command.model.ts';

const assessFlags = ({
  base_ref: baseRef,
  committed_only: committedOnly,
  escalate_item: item,
  escalate_reason: reason,
}: AssessToolInput): ReadonlyArray<string> => [
  ...(baseRef === undefined ? [] : [`--base-ref=${baseRef}`]),
  ...(committedOnly === true ? ['--committed-only'] : []),
  ...(item === undefined ? [] : [`--escalate-item=${item}`]),
  ...(reason === undefined ? [] : [`--escalate-reason=${reason}`]),
];

// Every typed tool becomes the same token list the `review` tool takes: one door, one contract.
export const toToolCommand = (call: ToolCall): ReadonlyArray<string> => {
  switch (call.tool) {
    case 'review':
      return call.input.command;
    case 'review_mode_status':
      return ['mode', 'status'];
    case 'review_capabilities':
      return call.input.contract === undefined
        ? ['capabilities']
        : ['capabilities', `--contract=${call.input.contract}`];
    case 'review_assess':
      return ['assess', ...assessFlags(call.input)];
  }
};
