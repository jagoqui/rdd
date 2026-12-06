import type { AutoCrlf } from '#snapshot/domain/eol/eol.model.ts';

export type ConfigValues = ReadonlyMap<string, string>;

export interface GitConfig {
  readonly get: (section: string, key: string, subsection?: string) => string | undefined;
  readonly getBool: (section: string, key: string, fallback: boolean, subsection?: string) => boolean;
}

export interface CheckinSettings {
  readonly autocrlf: AutoCrlf;
  readonly trustFileMode: boolean;
  readonly symlinks: boolean;
  readonly trustCtime: boolean;
}
