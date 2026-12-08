import type { TreeReader } from '#review-capture/application/ports/tree-reader.port.ts';

export interface ContextPorts {
  readonly trees: TreeReader;
}
