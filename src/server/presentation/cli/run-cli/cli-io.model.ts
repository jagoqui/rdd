export interface CliIo {
  readonly version: string;
  readonly cwd: () => string;
  readonly stdout: (text: string) => void;
  readonly stderr: (text: string) => void;
  readonly serve: (workspace: string) => Promise<void>;
}
