export const CLI_NAME = 'rdd-mcp';

export const HELP_TEXT = `Usage: ${CLI_NAME} [options]

Receipt-driven review MCP server. Serves over stdio by default, or over
stateless Streamable HTTP (POST /mcp) when --port is given.

Options:
  --workspace <dir>       Repository the server reviews (default: the current directory)
  --allow-root <dir>      A directory whose repositories a review may target besides the workspace; repeatable
  --port <n>              Serve Streamable HTTP on this port (0 picks a free one) instead of stdio
  --host <address>        Interface for --port (default: 127.0.0.1; any other needs RDD_HTTP_TOKEN)
  --allowed-host <names>  Extra hostnames the Host and Origin check accepts, comma separated, no port
                          (a container published on localhost: --host 0.0.0.0 --allowed-host localhost)
  -v, --version           Print the version and exit
  -h, --help              Print this help and exit

Environment:
  RDD_HTTP_TOKEN     Bearer token every HTTP request must carry (required off loopback)
  RDD_REMOTE_CONNECTOR  Absolute path or file URL of a module that connects the server to a gateway session
`;

export const START_FAILURE_TEXT = `${CLI_NAME}: the server failed to start\n`;
