export class ReviewStateImmutable extends Error {
  readonly code = 'review_state_immutable';

  constructor(lineage: string) {
    super(`review state ${lineage} changes an immutable field`);
    this.name = 'ReviewStateImmutable';
  }
}
