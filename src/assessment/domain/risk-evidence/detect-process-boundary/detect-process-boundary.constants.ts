export const PROCESS_SCAN_BYTE_LIMIT = 8 * 1024 * 1024;

const SPAWN_TOKEN = '(^|[^A-Za-z0-9_.])(subprocess|child_process|execute_process|exec)([^A-Za-z0-9_]|$)';
const SPAWN_CALL =
  'execSync\\(|getRuntime\\(\\)\\.exec\\(|ProcessBuilder|os\\.system\\(|os\\.exec[lv]p?e?\\(|posix_spawn|proc_open\\(|shell_exec\\(|passthru\\(|popen\\(|Process\\.Start\\(';

export const PROCESS_SPAWN_LINE = new RegExp(`(${SPAWN_TOKEN})|(${SPAWN_CALL})`, 'i');
