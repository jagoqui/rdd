export const CLI_NAME = 'rdd-mcp';

export const HELP_TEXT = `Usage: ${CLI_NAME} [options]

Receipt-driven review MCP server over stdio.

Options:
  --workspace <dir>  Repository the server reviews (default: the current directory)
  -v, --version      Print the version and exit
  -h, --help         Print this help and exit
`;

export const START_FAILURE_TEXT = `${CLI_NAME}: the server failed to start\n`;
