// Freezes the current-changes candidate exactly like the reference engine's
// `GIT_INDEX_FILE=<copy> git add -u -- . && git write-tree`, without the git
// binary and without writing anything outside `<common-dir>/<ns>/`.
//
// The temporary index lives in memory (feature log L2): entries are read from
// the real index, refreshed from the worktree with `add -u` semantics, turned
// into tree objects, diffed against HEAD, and only then persisted.
import { join } from 'node:path';

import type { RepositoryFs } from '../ports/repository-fs.ts';
import { compareBytes, pathsDigest, snapshotIdentity } from '../domain/identity.ts';
import { AttributeResolver } from './attributes.ts';
import { convertToGit, crlfAction, blobHasCrlf, type AutoCrlf } from './eol.ts';
import { RepositoryFeatureUnsupportedError, type UnsupportedFeature } from './errors.ts';
import { readIndex, type IndexEntry } from './index-reader.ts';
import {
  EMPTY_TREE,
  MODE_EXECUTABLE,
  MODE_FILE,
  MODE_GITLINK,
  MODE_SYMLINK,
  MODE_TREE,
  ObjectDatabase,
  decodeTree,
  encodeTree,
  hashObject,
  type TreeEntry,
} from './objects.ts';
import { discoverRepository, resolveCommonDir, resolveGitDir, type RepositoryLayout } from './repository.ts';

export interface FreezeOptions {
  worktree: string;
  /** Read side: worktree and repository (local disk or gateway mirror). */
  fs: RepositoryFs;
  /** Write side for `<common-dir>/<ns>/` (local disk or write-back channel). */
  stateFs?: RepositoryFs;
  namespace?: string;
  globalConfigPaths?: readonly string[];
  /** Parallel FS calls while refreshing entries. */
  concurrency?: number;
}

export interface FreezeResult {
  kind: 'current-changes';
  baseTree: string;
  candidateTree: string;
  paths: string[];
  pathsDigest: string;
  identity: string;
  stats: { entries: number; rehashed: number; objectsWritten: number };
}

interface CandidateEntry {
  path: string;
  mode: number;
  oid: string;
  skipWorktree: boolean;
}

interface PendingBlob {
  oid: string;
  content: Uint8Array;
}

const encoder = new TextEncoder();

async function mapLimit<T, R>(items: readonly T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await run(items[index]!);
    }
  });
  await Promise.all(workers);
  return results;
}

function groupByPath(entries: readonly IndexEntry[]): IndexEntry[][] {
  const groups: IndexEntry[][] = [];
  for (const entry of entries) {
    const last = groups[groups.length - 1];
    if (last !== undefined && last[0]!.path === entry.path) {
      last.push(entry);
    } else {
      groups.push([entry]);
    }
  }
  return groups;
}

async function resolveHeadCommit(layout: RepositoryLayout, objects: ObjectDatabase, fs: RepositoryFs, gitDir = layout.gitDir, commonDir = layout.commonDir): Promise<string | undefined> {
  const head = await fs.readFileIfExists(join(gitDir, 'HEAD'));
  if (head === undefined) {
    return undefined;
  }
  const text = new TextDecoder().decode(head).trim();
  if (!text.startsWith('ref:')) {
    return /^[0-9a-f]{40}$/.test(text) ? text : undefined;
  }
  const ref = text.slice(4).trim();
  const perWorktree = !ref.startsWith('refs/') || /^refs\/(worktree|bisect|rewritten)\//.test(ref);
  return objects.resolveRef(perWorktree ? gitDir : commonDir, ref);
}

async function readCommitTree(objects: ObjectDatabase, commit: string): Promise<string> {
  const object = await objects.read(commit);
  const match = /^tree ([0-9a-f]{40})$/m.exec(new TextDecoder().decode(object.content));
  if (object.type !== 'commit' || !match) {
    throw new Error(`object ${commit} is not a commit`);
  }
  return match[1]!;
}

export async function freezeCurrentChanges(options: FreezeOptions): Promise<FreezeResult> {
  const fs = options.fs;
  const stateFs = options.stateFs ?? fs;
  const namespace = options.namespace ?? 'rdd';
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(namespace)) {
    throw new Error(`invalid namespace ${JSON.stringify(namespace)}: one path segment of letters, digits, '.', '_' or '-'`);
  }
  const concurrency = options.concurrency ?? 64;
  const layout = await discoverRepository(fs, options.worktree, options.globalConfigPaths ? { globalConfigPaths: options.globalConfigPaths } : {});
  const objects = new ObjectDatabase(fs, stateFs, layout.commonDir, namespace);
  const attributes = new AttributeResolver(fs, layout.worktree, layout.commonDir);
  const config = layout.config;
  const autocrlfRaw = config.get('core', 'autocrlf')?.toLowerCase();
  const autocrlf: AutoCrlf = autocrlfRaw === 'input' ? 'input' : config.getBool('core', 'autocrlf', false) ? 'true' : 'false';
  const trustFileMode = config.getBool('core', 'filemode', true);
  const symlinks = config.getBool('core', 'symlinks', true);
  const trustCtime = config.getBool('core', 'trustctime', true);

  // Base: HEAD^{tree}, or the empty tree on an unborn branch.
  const headCommit = await resolveHeadCommit(layout, objects, fs);
  const baseTree = headCommit === undefined ? EMPTY_TREE : await readCommitTree(objects, headCommit);

  // Temporary index, in memory.
  const indexPath = join(layout.gitDir, 'index');
  const indexBytes = await fs.readFileIfExists(indexPath);
  const indexStat = indexBytes === undefined ? undefined : await fs.lstat(indexPath);
  const index = indexBytes === undefined ? { entries: [] as IndexEntry[] } : readIndex(indexBytes);
  const groups = groupByPath(index.entries);

  const isRacy = (entry: IndexEntry): boolean =>
    indexStat !== undefined &&
    indexStat.mtimeSec !== 0 &&
    (indexStat.mtimeSec < entry.mtimeSec || (indexStat.mtimeSec === entry.mtimeSec && indexStat.mtimeNsec <= entry.mtimeNsec));

  const refusals = new Map<UnsupportedFeature, string[]>();
  const refuse = (feature: UnsupportedFeature, path: string): void => {
    const paths = refusals.get(feature) ?? [];
    paths.push(path);
    refusals.set(feature, paths);
  };
  const pendingBlobs: PendingBlob[] = [];
  let rehashed = 0;

  const directoryChecks = new Map<string, Promise<boolean>>();
  const isRealDirectory = (logicalDir: string): Promise<boolean> => {
    let pending = directoryChecks.get(logicalDir);
    if (pending === undefined) {
      pending = fs.lstat(join(layout.worktree, ...logicalDir.split('/'))).then((stat) => stat?.kind === 'directory');
      directoryChecks.set(logicalDir, pending);
    }
    return pending;
  };
  const leadingDirectoriesAreReal = async (logicalPath: string): Promise<boolean> => {
    const segments = logicalPath.split('/');
    for (let depth = 1; depth < segments.length; depth += 1) {
      if (!(await isRealDirectory(segments.slice(0, depth).join('/')))) {
        return false;
      }
    }
    return true;
  };

  const refreshed = await mapLimit(groups, concurrency, async (group): Promise<CandidateEntry | undefined> => {
    const path = group[0]!.path;
    const stage0 = group.find((entry) => entry.stage === 0);
    if (stage0 !== undefined && (stage0.skipWorktree || stage0.assumeValid)) {
      return { path, mode: stage0.mode, oid: stage0.oid, skipWorktree: stage0.skipWorktree };
    }
    // git's has_symlink_leading_path: a path under a symlinked (or missing)
    // directory counts as deleted and is never read through the link.
    if (!(await leadingDirectoriesAreReal(path))) {
      return undefined;
    }
    const absolute = join(layout.worktree, ...path.split('/'));
    const stat = await fs.lstat(absolute);

    if (stat?.kind === 'directory') {
      // git's check_removed: a directory stays tracked only as a gitlink
      // whose HEAD resolves; a former gitlink keeps its oid when it cannot.
      const subGitDir = await resolveGitDir(fs, absolute);
      const head = subGitDir === undefined ? undefined : await resolveHeadCommit(layout, objects, fs, subGitDir, await resolveCommonDir(fs, subGitDir));
      if (stage0?.mode === MODE_GITLINK) {
        return { path, mode: MODE_GITLINK, oid: head ?? stage0.oid, skipWorktree: false };
      }
      return head === undefined ? undefined : { path, mode: MODE_GITLINK, oid: head, skipWorktree: false };
    }
    if (stat === undefined || stat.kind === 'other') {
      return undefined; // deleted: `add -u` drops it
    }

    if (stage0 !== undefined && !stage0.intentToAdd && !isRacy(stage0)) {
      const sameType = stat.kind === 'symlink' ? stage0.mode === MODE_SYMLINK : stage0.mode !== MODE_SYMLINK;
      const sameExec = !trustFileMode || stat.kind !== 'file' || ((stat.mode & 0o100) !== 0) === (stage0.mode === MODE_EXECUTABLE);
      const unchanged =
        sameType &&
        sameExec &&
        stat.mtimeSec === stage0.mtimeSec &&
        stat.mtimeNsec === stage0.mtimeNsec &&
        (!trustCtime || (stat.ctimeSec === stage0.ctimeSec && stat.ctimeNsec === stage0.ctimeNsec)) &&
        stat.ino === stage0.ino &&
        stat.uid === stage0.uid &&
        stat.gid === stage0.gid &&
        stat.size === stage0.size;
      if (unchanged) {
        return { path, mode: stage0.mode, oid: stage0.oid, skipWorktree: false };
      }
    }

    rehashed += 1;
    let mode: number;
    let content: Uint8Array;
    if (stat.kind === 'symlink' && symlinks) {
      mode = MODE_SYMLINK;
      content = encoder.encode(await fs.readlink(absolute));
    } else {
      const attrs = await attributes.attributesFor(path);
      const filter = attrs.get('filter');
      if (typeof filter === 'string' || filter === true) refuse('filter', path);
      if (attrs.get('ident') === true) refuse('ident', path);
      if (typeof attrs.get('working-tree-encoding') === 'string') refuse('working-tree-encoding', path);
      const raw = await fs.readFile(absolute);
      const indexBlob = stage0 ?? group.find((entry) => entry.stage === 2);
      content = await convertToGit(raw, crlfAction(attrs, autocrlf), async () =>
        indexBlob === undefined || indexBlob.intentToAdd ? false : blobHasCrlf((await objects.read(indexBlob.oid)).content),
      );
      if (!symlinks && stage0?.mode === MODE_SYMLINK) {
        mode = MODE_SYMLINK;
      } else if (trustFileMode) {
        mode = stat.mode & 0o100 ? MODE_EXECUTABLE : MODE_FILE;
      } else {
        mode = stage0 !== undefined && (stage0.mode === MODE_FILE || stage0.mode === MODE_EXECUTABLE) ? stage0.mode : MODE_FILE;
      }
    }
    const oid = hashObject('blob', content);
    if (stage0 === undefined || stage0.intentToAdd || oid !== stage0.oid) {
      pendingBlobs.push({ oid, content });
    }
    return { path, mode, oid, skipWorktree: false };
  });

  const candidate = refreshed.filter((entry): entry is CandidateEntry => entry !== undefined);
  const builtTrees = new Map<string, Uint8Array>();
  const candidateTree = buildTree(candidate, builtTrees);

  const changed: string[] = [];
  const treesToWrite = new Set<string>();
  await diffTrees(objects, builtTrees, baseTree, candidateTree, '', changed, treesToWrite);
  changed.sort(compareBytes);

  const changedSet = new Set(changed);
  for (const entry of candidate) {
    if (entry.skipWorktree && changedSet.has(entry.path)) {
      refuse('skip-worktree', entry.path);
    }
  }
  const [firstRefusal] = refusals;
  if (firstRefusal !== undefined) {
    throw new RepositoryFeatureUnsupportedError(firstRefusal[0], { paths: firstRefusal[1].sort(compareBytes) });
  }

  // Persist only now: a refused freeze writes nothing at all.
  let objectsWritten = 0;
  const written = await mapLimit(pendingBlobs, concurrency, (blob) => objects.write('blob', blob.content, blob.oid));
  objectsWritten += written.filter(Boolean).length;
  const trees = [...treesToWrite].map((oid) => ({ oid, content: builtTrees.get(oid)! }));
  const writtenTrees = await mapLimit(trees, concurrency, (tree) => objects.write('tree', tree.content, tree.oid));
  objectsWritten += writtenTrees.filter(Boolean).length;

  const digest = pathsDigest(changed);
  return {
    kind: 'current-changes',
    baseTree,
    candidateTree,
    paths: changed,
    pathsDigest: digest,
    identity: snapshotIdentity({ kind: 'current-changes', baseTree, candidateTree, pathsDigest: digest }),
    stats: { entries: candidate.length, rehashed, objectsWritten },
  };
}

interface DirectoryNode {
  files: TreeEntry[];
  dirs: Map<string, DirectoryNode>;
}

function buildTree(entries: readonly CandidateEntry[], out: Map<string, Uint8Array>): string {
  const root: DirectoryNode = { files: [], dirs: new Map() };
  for (const entry of entries) {
    const segments = entry.path.split('/');
    let node = root;
    for (const segment of segments.slice(0, -1)) {
      let child = node.dirs.get(segment);
      if (child === undefined) {
        child = { files: [], dirs: new Map() };
        node.dirs.set(segment, child);
      }
      node = child;
    }
    node.files.push({ name: segments[segments.length - 1]!, mode: entry.mode, oid: entry.oid });
  }
  const hashNode = (node: DirectoryNode): string => {
    const treeEntries: TreeEntry[] = [...node.files];
    for (const [name, child] of node.dirs) {
      treeEntries.push({ name, mode: MODE_TREE, oid: hashNode(child) });
    }
    const content = encodeTree(treeEntries);
    const oid = hashObject('tree', content);
    out.set(oid, content);
    return oid;
  };
  return hashNode(root);
}

/** `diff-tree -r --no-renames --ignore-submodules=none` path semantics. */
async function diffTrees(
  objects: ObjectDatabase,
  built: Map<string, Uint8Array>,
  baseOid: string | undefined,
  candidateOid: string | undefined,
  prefix: string,
  out: string[],
  treesToWrite: Set<string>,
): Promise<void> {
  if (baseOid === candidateOid) {
    return;
  }
  if (candidateOid !== undefined) {
    treesToWrite.add(candidateOid);
  }
  const read = async (oid: string | undefined): Promise<TreeEntry[]> => {
    if (oid === undefined) return [];
    const local = built.get(oid);
    if (local !== undefined) return decodeTree(local);
    return objects.readTree(oid);
  };
  const [base, candidate] = await Promise.all([read(baseOid), read(candidateOid)]);
  const names = new Map<string, { base?: TreeEntry; candidate?: TreeEntry }>();
  for (const entry of base) names.set(entry.name, { base: entry });
  for (const entry of candidate) names.set(entry.name, { ...names.get(entry.name), candidate: entry });

  const nested: Promise<void>[] = [];
  for (const [name, pair] of names) {
    const path = prefix + name;
    const b = pair.base;
    const c = pair.candidate;
    if (b !== undefined && c !== undefined && b.oid === c.oid && b.mode === c.mode) {
      continue;
    }
    const bTree = b?.mode === MODE_TREE;
    const cTree = c?.mode === MODE_TREE;
    const bLeaf = b !== undefined && !bTree;
    const cLeaf = c !== undefined && !cTree;
    if (bLeaf || cLeaf) {
      out.push(path); // once, even when a leaf replaces a leaf
    }
    if (bTree || cTree) {
      nested.push(diffTrees(objects, built, bTree ? b!.oid : undefined, cTree ? c!.oid : undefined, path + '/', out, treesToWrite));
    }
  }
  await Promise.all(nested);
}
