export class ReviewStateTransitionIllegal extends Error {
  readonly code = 'review_state_transition_illegal';

  constructor(lineage: string, from: string, to: string) {
    super(`review state ${lineage} cannot move from ${from} to ${to}`);
    this.name = 'ReviewStateTransitionIllegal';
  }
}
