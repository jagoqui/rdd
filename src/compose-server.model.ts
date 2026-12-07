export interface ServerFacts {
  readonly workspace: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly homeDir: string;
  readonly fetch: typeof fetch;
  readonly packageName: string;
  readonly packageVersion: string;
  readonly entryFile: string | undefined;
}
