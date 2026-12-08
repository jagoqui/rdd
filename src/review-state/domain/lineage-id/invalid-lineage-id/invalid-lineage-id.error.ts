export class InvalidLineageId extends Error {
  readonly code = 'invalid_lineage_id';

  constructor(lineage: string) {
    super(`lineage id ${lineage} is not a canonical lowercase kebab-case identifier of at most 128 bytes`);
    this.name = 'InvalidLineageId';
  }
}
