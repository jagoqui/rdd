export interface ExclusiveFileWriter {
  readonly writeFileExclusive: (path: string, data: Uint8Array) => Promise<boolean>;
}
