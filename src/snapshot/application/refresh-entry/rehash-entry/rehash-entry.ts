import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import type { RefreshContext, RehashTarget } from '#snapshot/application/refresh-entry/refresh-context.model.ts';
import type { CandidateEntry } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';
import { checkinMode } from '#snapshot/domain/candidate-tree/checkin-mode/checkin-mode.ts';
import { blobHasCrlf } from '#snapshot/domain/eol/blob-has-crlf/blob-has-crlf.ts';
import { convertToGit } from '#snapshot/domain/eol/convert-to-git/convert-to-git.ts';
import { crlfAction } from '#snapshot/domain/eol/crlf-action/crlf-action.ts';
import { unsupportedAttributeFeatures } from '#snapshot/domain/git-attributes/unsupported-attribute-features/unsupported-attribute-features.ts';
import type { IndexEntry } from '#snapshot/domain/git-index/git-index.model.ts';
import { MODE_SYMLINK } from '#snapshot/domain/git-object/git-object.constants.ts';
import { hashObject } from '#snapshot/domain/git-object/hash-object/hash-object.ts';

interface CheckinBlob {
  readonly mode: number;
  readonly content: Uint8Array;
}

const encoder = new TextEncoder();

const indexBlobHasCrlf = async (objects: ObjectDatabase, entry: IndexEntry | undefined): Promise<boolean> =>
  entry !== undefined && !entry.intentToAdd && blobHasCrlf((await objects.read(entry.oid)).content);

const readSymlinkBlob = async (context: RefreshContext, target: RehashTarget): Promise<CheckinBlob> => ({
  mode: MODE_SYMLINK,
  content: encoder.encode(await context.fs.readlink(target.absolute)),
});

const readFileBlob = async (context: RefreshContext, target: RehashTarget): Promise<CheckinBlob> => {
  const attributes = await context.attributes.attributesFor(target.path);
  for (const feature of unsupportedAttributeFeatures(attributes)) {
    context.refusals.refuse(feature, target.path);
  }
  const raw = await context.fs.readFile(target.absolute);
  const indexBlob = target.stage0 ?? target.group.find((entry) => entry.stage === 2);
  const content = await convertToGit(raw, crlfAction(attributes, context.settings.autocrlf), () =>
    indexBlobHasCrlf(context.objects, indexBlob),
  );
  return { mode: checkinMode(target.stat, target.stage0, context.settings), content };
};

// `git add -u` for one path whose stat data changed: read, convert to the stored form, hash.
export const rehashEntry = async (context: RefreshContext, target: RehashTarget): Promise<CandidateEntry> => {
  context.counters.rehashed += 1;
  // git index_path reads the link whenever lstat reports one: core.symlinks only decides how checkout writes it.
  const blob =
    target.stat.kind === 'symlink' ? await readSymlinkBlob(context, target) : await readFileBlob(context, target);
  const oid = hashObject('blob', blob.content);
  const stage0 = target.stage0;
  if (stage0 === undefined || stage0.intentToAdd || oid !== stage0.oid) {
    context.pendingBlobs.push({ oid, content: blob.content });
  }
  return { path: target.path, mode: blob.mode, oid, skipWorktree: false };
};
