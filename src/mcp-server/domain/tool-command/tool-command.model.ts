export interface ReviewToolInput {
  readonly command: ReadonlyArray<string>;
}

export interface CapabilitiesToolInput {
  readonly contract?: string | undefined;
}

export interface StatusToolInput {
  readonly lineage?: string | undefined;
}

export interface AssessToolInput {
  readonly base_ref?: string | undefined;
  readonly committed_only?: boolean | undefined;
  readonly untracked_scope?: 'exclude' | 'select' | undefined;
  readonly expected_untracked_inventory?: string | undefined;
  readonly intended_untracked?: ReadonlyArray<string> | undefined;
  readonly escalate_item?: number | undefined;
  readonly escalate_reason?: string | undefined;
}

export type ToolCall =
  | { readonly tool: 'review'; readonly input: ReviewToolInput }
  | { readonly tool: 'review_mode_status' }
  | { readonly tool: 'review_status'; readonly input: StatusToolInput }
  | { readonly tool: 'review_capabilities'; readonly input: CapabilitiesToolInput }
  | { readonly tool: 'review_assess'; readonly input: AssessToolInput };
