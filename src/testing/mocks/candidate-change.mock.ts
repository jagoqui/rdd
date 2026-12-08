import type { CandidateChange } from '#assessment/application/read-candidate-changes/candidate-change.model.ts';
import { diffLines } from '#assessment/domain/line-diff/diff-lines/diff-lines.ts';

const REGULAR_MODE = 0o100644;
const encoder = new TextEncoder();

interface CandidateChangeOptions {
  readonly path: string;
  readonly oldText?: string;
  readonly newText?: string;
  readonly oldMode?: number;
  readonly newMode?: number;
  readonly binary?: boolean;
  readonly generated?: boolean;
  readonly modeOnly?: boolean;
  readonly newSize?: number;
}

const encode = (text: string | undefined): Uint8Array | undefined =>
  text === undefined ? undefined : encoder.encode(text);

export const createCandidateChange = (options: CandidateChangeOptions): CandidateChange => {
  const oldContent = encode(options.oldText);
  const newContent = encode(options.newText);
  const { added, deleted } = diffLines(oldContent, newContent);
  const counted = options.binary === true || options.generated === true || options.modeOnly === true;
  return {
    stat: {
      path: options.path,
      additions: counted ? 0 : added.length,
      deletions: counted ? 0 : deleted,
      binary: options.binary ?? false,
      generated: options.generated ?? false,
      modeOnly: options.modeOnly ?? false,
      oldMode: oldContent === undefined ? undefined : (options.oldMode ?? REGULAR_MODE),
      newMode: newContent === undefined ? undefined : (options.newMode ?? REGULAR_MODE),
    },
    oldSize: oldContent?.length ?? 0,
    newSize: options.newSize ?? newContent?.length ?? 0,
    readOld: async () => oldContent,
    readNew: async () => newContent,
  };
};
