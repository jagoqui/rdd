import type { CaptureRole } from '#review-capture/domain/capture-role/capture-role.model.ts';

export interface RoleBinding {
  readonly lineage: string;
  readonly revision: string;
  readonly subjectHash: string;
  readonly role: CaptureRole;
  readonly lens?: string;
  readonly order?: number;
}
