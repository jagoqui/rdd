export class ReviewStateCorrupt extends Error {
  readonly code = 'review_state_corrupt';

  constructor(lineage: string) {
    super(`review state record for lineage ${lineage} is unreadable`);
    this.name = 'ReviewStateCorrupt';
  }
}
