import type { FileStat } from '#snapshot/domain/file-stat/file-stat.model.ts';

export interface InMemoryFsContent {
  readonly files?: Readonly<Record<string, string | Uint8Array>>;
  readonly stats?: Readonly<Record<string, FileStat>>;
  readonly links?: Readonly<Record<string, string>>;
  readonly directories?: Readonly<Record<string, Array<string>>>;
}
