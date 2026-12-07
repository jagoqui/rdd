import type { GateName } from '#review-validate/domain/gate-name/gate-name.model.ts';

export interface GateResultWire {
  readonly schema: 'rdd.review-gate-result/v1';
  readonly result: 'invalidated';
  readonly allowed: false;
  readonly action: 'repository-policy';
  readonly reason: string;
  readonly context: { readonly gate: GateName };
  readonly delivery: 'unmanaged' | 'disabled/unmanaged';
}
