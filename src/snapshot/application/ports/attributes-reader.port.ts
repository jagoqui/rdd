import type { Attributes } from '#snapshot/domain/git-attributes/git-attributes.model.ts';

export interface AttributesReader {
  readonly attributesFor: (logicalPath: string) => Promise<Attributes>;
}
