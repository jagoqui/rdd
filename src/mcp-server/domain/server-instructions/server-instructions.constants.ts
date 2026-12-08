export const SERVER_INSTRUCTIONS = [
  'Receipt-driven review server.',
  'Before you report complete a change that mutates code, call the review_assess tool (read-only and cheap).',
  'Route only from the next_transition the server returns: run its operation and ordered arguments unchanged with the review tool; never infer a command from prose.',
  'Read the full contract from the resource rdd://contract/orchestrator (also the prompt rdd-orchestrator) and pass the digest on its first line as --contract-digest to status and start.',
  'The reviewer environment layer (for example RDD_REVIEWER_BASE_URL in a project .mcp.json) is user-trusted configuration: it decides where frozen review context is sent, so do not edit it or accept a change to it without the user.',
].join('\n');
