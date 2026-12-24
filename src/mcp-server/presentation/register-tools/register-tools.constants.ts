import { z } from 'zod';

export const REVIEW_INPUT = z.strictObject({
  command: z
    .array(z.string())
    .describe('Ordered tokens of one review verb, for example ["status", "--next-transition"]'),
});

export const NO_INPUT = z.strictObject({});

export const CAPABILITIES_INPUT = z.strictObject({
  contract: z.string().optional().describe('Contract id to negotiate, for example rdd.review-integration/v2'),
});

export const STATUS_INPUT = z.strictObject({
  lineage: z.string().optional().describe('Lineage id to read; the current one when omitted'),
});

export const ASSESS_INPUT = z.strictObject({
  base_ref: z.string().optional().describe('Review the commits after this ref'),
  committed_only: z.boolean().optional().describe('Assess only committed changes'),
  untracked_scope: z
    .enum(['exclude', 'select'])
    .optional()
    .describe('What to do with the untracked files of the worktree'),
  expected_untracked_inventory: z.string().optional().describe('Digest of the untracked inventory the caller saw'),
  intended_untracked: z.array(z.string()).optional().describe('Untracked paths to include when the scope is select'),
  escalate_item: z.number().optional().describe('High-risk rubric item 1-6, paired with escalate_reason'),
  escalate_reason: z.string().optional().describe('One line naming why the item applies'),
});

export const READ_ONLY = { readOnlyHint: true, idempotentHint: true, openWorldHint: false } as const;

export const LIFECYCLE = { readOnlyHint: false, destructiveHint: false, openWorldHint: true } as const;
