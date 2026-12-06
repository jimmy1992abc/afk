// The review target: what `--base` / `--commit` / `--uncommitted` select, the
// scope label that names it, and the diff that describes it.
//
// The scope label carries no instruction about HOW to inspect the target. That
// clause is transport-specific — a reviewer with read tools is told to go
// looking, a reviewer given a snapshot must not be — so each gate supplies its
// own. See the spec, "prompt.mjs holds only the transport-invariant part".

import {
  closeSync, constants, fstatSync, openSync, readFileSync, realpathSync, rmSync, utimesSync, writeFileSync,
} from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

import { detectBase, git, gitTry, hasRef, RAW_DIFF_FLAGS, resolveBase } from './git.mjs';
import { gateWorkDir } from './workdir.mjs';

// One reader for both spellings a caller may use. Scanning for the bare token
// alone missed `--flag=value` entirely, which is how a declaration a guard
// depends on read as absent.
export function readOption(args, name) {
  const list = Array.isArray(args) ? args : [];
  const hits = [];
  for (let i = 0; i < list.length; i++) {
    const arg = typeof list[i] === 'string' ? list[i] : '';
    if (arg === name) {
      const next = i + 1 < list.length ? list[i + 1] : undefined;
      // A following flag is the next option, not this one's operand.
      hits.push(next !== undefined && !String(next).startsWith('--') ? String(next) : '');
    } else if (arg.startsWith(`${name}=`)) {
      hits.push(arg.slice(name.length + 1));
    }
  }
  if (hits.length === 0) return { supplied: false, value: '', duplicate: false };
  // First in argv order wins, and a second occurrence is reported rather than
  // silently resolved: a wrapper appending a declaration must not overrule the
  // one already there, which is how a guard gets talked past.
  return { supplied: true, value: hits[0], duplicate: hits.length > 1 };
}

export function optVal(args, name) {
  const read = readOption(args, name);
  return read.supplied && read.value ? read.value : null;
}

export function literalPath(path) {
  return `:(top,literal)${path}`;
}

export function parseNameStatusZ(text) {
  const tokens = String(text).split('\0');
  const entries = [];
  let index = 0;
  while (index < tokens.length && tokens[index]) {
    const status = tokens[index++];
    if (/^[RC]/.test(status)) {
      const oldPath = tokens[index++];
      const path = tokens[index++];
      if (oldPath && path) entries.push({ status, oldPath, path });
    } else {
      const path = tokens[index++];
      if (path) entries.push({ status, oldPath: null, path });
    }
  }
  return entries;
}

// Absolute path a design target resolves to. Both validateTarget and readDesign
// go through here so they check and load the SAME file.
function designPath(target, cwd) {
  return cwd ? resolve(cwd, target.path) : target.path;
}

// Precedence: --design (a different KIND of review, not a range) first, then
// --commit, --uncommitted, and finally a branch comparison. Matches the order
// every gate already applied, with design ahead of all diff selectors.
export function parseTarget(argv, { cwd, base: baseOverride } = {}) {
  // Detect PRESENCE, not just a value: a valueless `--design` (the flag as the
  // final argument) must still select the design kind. Reading the value with
  // optVal alone would return null and fall through to a diff selector — the lib
  // gates would then review the PR diff while the ledger records a clean
  // design-stage gate with no design reviewed. A present-but-valueless `--design`
  // is operator error validateTarget rejects loudly.
  const designFlag = readOption(argv, '--design');
  const commitDup = readOption(argv, '--commit');
  for (const [flag, read] of [['--design', designFlag], ['--commit', commitDup]]) {
    if (read.duplicate) {
      return {
        kind: 'error',
        reason: `${flag} was supplied more than once; refusing to guess which target was meant.`,
        label: `an ambiguous target (${flag} given twice)`,
      };
    }
  }
  // A target-naming flag with no operand is an error wherever it appears, so it
  // is checked before any target is selected — otherwise `--design x --commit`
  // returns the design and the malformed flag is never seen. `--base` is not
  // included: it narrows the branch target rather than naming one, and is
  // deliberately absent-when-valueless so detection supplies it.
  if (commitDup.supplied && !commitDup.value) {
    return {
      kind: 'error',
      reason: '--commit was supplied with no value; refusing to review a target that was not named.',
      label: 'an unnamed target (--commit had no value)',
    };
  }
  if (designFlag.supplied) {
    const design = designFlag.value || null;
    // A design target names a document, not a diff range. It carries no
    // `command`: it must never reach collectDiff, whose branch case would
    // otherwise diff `undefined...HEAD`.
    return {
      kind: 'design',
      path: design,
      label: design ? `the design document at ${design}` : 'a design document (no --design path given)',
    };
  }

  const commit = optVal(argv, '--commit');
  if (commit) {
    return {
      kind: 'commit',
      commit,
      label: `the single commit ${commit}`,
      command: `git show ${commit}`,
    };
  }

  if (argv.includes('--uncommitted')) {
    return {
      kind: 'uncommitted',
      label: 'all uncommitted changes (staged, unstaged, and untracked)',
      command: 'git diff HEAD',
      // `git diff HEAD` shows tracked changes ONLY — a brand-new file produces
      // an entirely empty diff. A reviewer told to inspect just that command
      // would review a change consisting of new files as if it were empty, so a
      // reviewer holding tools gets the fuller instruction.
      inspect: 'git diff HEAD, git status, and git ls-files --others --exclude-standard (read each untracked file — they are absent from the diff)',
    };
  }

  const rawBase = baseOverride || optVal(argv, '--base') || detectBase({ cwd });
  const base = resolveBase(rawBase, { cwd });
  return {
    kind: 'branch',
    base,
    label: `the changes on the current branch versus ${base}`,
    command: `git diff ${base}...HEAD`,
  };
}

/**
 * Check that the target names something git can actually resolve.
 *
 * Without this, a bad ref is indistinguishable from a clean tree: `git()`
 * returns '' for a failed command, so `--commit does-not-exist` collapses to an
 * empty diff and the gate reports "no changes" — a targeting FAILURE recorded as
 * a benign skip, which is the wrong direction to fail in.
 */
export function validateTarget(target, { cwd } = {}) {
  // A target that could not be parsed is invalid here, not merely unusual: the
  // caller's next step is a guard or an invocation, and an unhandled kind would
  // reach a gate with no command and let it return a verdict about nothing.
  if (target.kind === 'error') {
    return { ok: false, reason: target.reason || 'the review target could not be parsed.' };
  }
  // The design kind owns its own existence check here — the SINGLE owner, so a
  // missing/unreadable doc yields one reason and one I/O. A typo'd --design path
  // must fail loudly (emitError, nonzero), never skip: skipping a diff gate means
  // declining to review one's own work (safe), but skipping here would mean no
  // independent review happened at all (unsafe).
  if (target.kind === 'design') {
    if (!target.path) {
      return { ok: false, reason: '--design requires a path to a design document.' };
    }
    // Open for reading, not statSync: metadata being visible does not prove the
    // CONTENTS can be read (an ACL-denied or locked file passes a stat check,
    // then readDesign's readFileSync throws uncaught with no marker block). One
    // open verifies existence AND readability; fstat on the handle rejects a
    // directory. readDesign then does the full read of a path proven readable
    // here — validateTarget stays the single owner of the check.
    let fd;
    try {
      fd = openSync(designPath(target, cwd), 'r');
    } catch {
      return { ok: false, reason: `--design "${target.path}" does not exist or cannot be read.` };
    }
    try {
      if (!fstatSync(fd).isFile()) {
        return { ok: false, reason: `--design "${target.path}" is not a file.` };
      }
    } finally {
      closeSync(fd);
    }
    return { ok: true };
  }

  // `^{commit}` peels to a commit or fails. Plain hasRef also accepts a blob or
  // tree expression (`HEAD:package.json`), whose `git show` output would then be
  // reviewed as if it were the requested diff.
  if (target.kind === 'commit' && !hasRef(`${target.commit}^{commit}`, { cwd })) {
    return { ok: false, reason: `--commit "${target.commit}" does not resolve to a commit in this repository.` };
  }
  if (target.kind === 'branch' && !hasRef(target.base, { cwd })) {
    return { ok: false, reason: `base "${target.base}" does not resolve to a ref in this repository.` };
  }
  return { ok: true };
}

/**
 * Load a design document's full text. validateTarget fast-fails the common
 * missing/unreadable case first, but a file can change between that check and
 * this separate read (TOCTOU). So the read failure is RETURNED, never thrown:
 * the gate routes `error` through the protocol (ERROR + nonzero marker block)
 * instead of dying with no marker at all. A design target never reaches
 * collectDiff; this is its loader instead.
 */
export function readDesign(target, { cwd } = {}) {
  const path = designPath(target, cwd);
  try {
    return { text: readFileSync(path, 'utf8'), path, error: null };
  } catch (e) {
    return { text: '', path, error: `--design "${target.path}" could not be read (${e.code || e.message}).` };
  }
}

// Copies from one handle that is checked to be a regular file, so a FIFO or
// device cannot hold the gate outside any git timeout.
function copyIndex(source, copy) {
  let input;
  try {
    input = openSync(source, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  } catch (err) {
    // A repository with no index file reads as an empty index either way.
    return err.code === 'ENOENT' ? null : err.message;
  }
  try {
    const info = fstatSync(input);
    if (!info.isFile()) return `${source} is not a regular file`;
    writeFileSync(copy, readFileSync(input), { flag: 'wx' });
    // Git rechecks an entry as new as the index file, so the copy keeps the
    // original's time, rounded down so that more entries are rechecked.
    const stamp = Math.floor(info.mtimeMs / 1000);
    utimesSync(copy, stamp, stamp);
    return null;
  } catch (err) {
    return err.message;
  } finally {
    closeSync(input);
  }
}

// The gate's temp directory may sit inside the worktree; nothing under it is
// part of the change.
function underDir(dir, root) {
  const rel = relative(realpathSync.native(root), realpathSync.native(resolve(dir)));
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return () => false;
  const prefix = `${rel.split(sep).join('/')}/`;
  return (path) => `${path}/`.startsWith(prefix);
}

// Git's refresh rewrites whichever index it read, so the working-tree diffs read
// a private copy and the repository's own index is never written.
function withPrivateIndex(gitOptions, fail, read) {
  const located = gitTry(['rev-parse', '--git-path', 'index'], gitOptions);
  const indexPath = located.out.replace(/\r?\n$/, '');
  if (!located.ok || !indexPath) return fail('the index location', located.err);
  const work = gateWorkDir('afk-index-');
  if (work.error) return fail('a private copy of the index', work.error);
  // Absolute: git resolves a relative index path from the top of the worktree.
  const copy = resolve(work.path, 'index');
  try {
    const copyError = copyIndex(resolve(gitOptions.cwd || '.', indexPath), copy);
    if (copyError) return fail('a private copy of the index', copyError);
    return read({ ...gitOptions, env: { GIT_INDEX_FILE: copy } }, work.path);
  } finally {
    // A leftover copy is harmless; a throw here would replace the outcome.
    try { rmSync(work.path, { recursive: true, force: true, maxRetries: 3 }); } catch { /* best effort */ }
  }
}

/**
 * Collect the material a gate reviews.
 *
 * The diff itself is fetched with gitTry, not git: an unreviewable target must
 * surface as `error`, never as an empty diff. Every finding in this area came
 * from the same root confusion — an empty git result taken as proof of absence
 * — so the distinction is made once, here, rather than guarded per call site.
 * `validateTarget` is not sufficient on its own: a ref can exist and the diff
 * still fail (unrelated histories have no merge base, and `a...b` exits 128).
 */
export function collectDiff(target, { cwd, detectCopiesHarder = false, spawnImpl } = {}) {
  const gitOptions = { cwd, spawnImpl };
  // NUL-delimited: git quotes paths containing special characters by default,
  // and a filename may legally contain a newline. Splitting on '\n' yields
  // escaped or fragmented non-paths — which for the untracked list means the
  // reviewer is told to read files that do not exist, while the real new files
  // (absent from the diff) go unreviewed.
  const list = (text) => text.split('\0').filter(Boolean);
  const fail = (what, err) => ({
    diff: '', stat: '', changedFiles: [], untracked: [], entries: [],
    error: `git could not read ${what}${err ? `: ${err}` : ''}`,
  });
  const copyDetection = detectCopiesHarder ? ['--find-copies-harder'] : [];

  if (target.kind === 'commit') {
    const parents = gitTry(['rev-list', '--parents', '-n', '1', target.commit], gitOptions);
    if (!parents.ok) return fail(`commit ${target.commit}`, parents.err);
    if (parents.out.trim().split(/\s+/).length > 2) {
      return fail(`merge commit ${target.commit}`, 'select a parent-relative branch range instead');
    }
    const show = gitTry(['show', ...RAW_DIFF_FLAGS, '--no-relative', target.commit], gitOptions);
    if (!show.ok) return fail(`commit ${target.commit}`, show.err);
    const names = gitTry([
      'diff-tree', ...RAW_DIFF_FLAGS, '--root', '--no-commit-id', '-r', '-z', '-M', '-C',
      ...copyDetection, '--no-relative', '--name-status', target.commit,
    ], gitOptions);
    if (!names.ok) return fail(`commit ${target.commit}`, names.err);
    return {
      diff: show.out,
      stat: git(['show', ...RAW_DIFF_FLAGS, '--no-relative', '--stat', '--oneline', target.commit], gitOptions),
      changedFiles: list(git(['show', ...RAW_DIFF_FLAGS, '--no-relative', '--name-only', '-z', '--pretty=format:', target.commit], gitOptions)),
      untracked: [],
      entries: parseNameStatusZ(names.out),
      error: null,
    };
  }

  if (target.kind === 'uncommitted') {
    return withPrivateIndex(gitOptions, fail, (gitOptions, privateDir) => {
      // Content, not cached timestamps, decides what changed: without git's default
      // refresh an unchanged file counts as edited.
      const refreshed = ['-c', 'diff.autoRefreshIndex=true'];
      // `git diff HEAD` shows the working tree only, so a staged change that the
      // working tree then deletes, reverts or edits would be committed unreviewed.
      const names0 = (extra) => gitTry([...refreshed, 'diff', ...RAW_DIFF_FLAGS, '--no-relative', '--no-renames', '--name-only', '-z', ...extra], gitOptions);
      const [staged, visible, unstaged] = [['--cached', 'HEAD'], ['HEAD'], ['--ignore-submodules=dirty']].map(names0);
      const unread = [staged, visible, unstaged].find((result) => !result.ok);
      if (unread) return fail('the staged changes', unread.err);
      // Untracked files appear in NO diff. Returned separately so a gate whose
      // reviewer cannot run git can inject their contents itself.
      const top = gitTry(['rev-parse', '--show-toplevel'], gitOptions);
      if (!top.ok || !top.out.trim()) return fail('the worktree root', top.err);
      const worktreeRoot = top.out.trim();
      const untrackedResult = gitTry(['ls-files', '--others', '--exclude-standard', '-z'], { ...gitOptions, cwd: worktreeRoot });
      if (!untrackedResult.ok) return fail('the repository-wide untracked inventory', untrackedResult.err);
      let isPrivate;
      try {
        isPrivate = underDir(privateDir, worktreeRoot);
      } catch (err) {
        return fail('the worktree root', err.message);
      }
      const untracked = list(untrackedResult.out).filter((path) => !isPrivate(path));
      const shown = new Set(list(visible.out));
      const edited = new Set(list(unstaged.out));
      // A staged path that is also untracked is a staged deletion recreated on
      // disk: the commit deletes it while the review would show a new file.
      const loose = new Set(untracked);
      const hidden = list(staged.out).filter((path) => !shown.has(path) || edited.has(path) || loose.has(path));
      if (hidden.length) {
        return {
          ...fail('the uncommitted changes'),
          error: `staged changes that differ from the working tree would not be reviewed: ${hidden.map((path) => JSON.stringify(path)).join(', ')}. Stage or unstage them so the index and the working tree agree`,
        };
      }
      const diff = gitTry([...refreshed, 'diff', ...RAW_DIFF_FLAGS, '--no-relative', 'HEAD'], gitOptions);
      if (!diff.ok) return fail('the uncommitted changes', diff.err);
      const trackedResult = gitTry([...refreshed, 'diff', ...RAW_DIFF_FLAGS, '--no-relative', '--name-only', '-z', 'HEAD'], gitOptions);
      if (!trackedResult.ok) return fail('the tracked inventory', trackedResult.err);
      const tracked = list(trackedResult.out);
      const names = gitTry([
        ...refreshed, 'diff', ...RAW_DIFF_FLAGS, '--no-relative', '--name-status', '-z', '-M', '-C', ...copyDetection, 'HEAD',
      ], gitOptions);
      if (!names.ok) return fail('the uncommitted changes', names.err);
      return {
        diff: diff.out,
        worktreeRoot,
        stat: git([...refreshed, 'diff', ...RAW_DIFF_FLAGS, '--no-relative', '--stat', 'HEAD'], gitOptions),
        changedFiles: [...new Set([...tracked, ...untracked])],
        untracked,
        entries: [
          ...parseNameStatusZ(names.out),
          ...untracked.map((path) => ({ status: '?', oldPath: null, path })),
        ],
        error: null,
      };
    });
  }

  const range = `${target.base}...HEAD`;
  const diff = gitTry(['diff', ...RAW_DIFF_FLAGS, '--no-relative', range], gitOptions);
  if (!diff.ok) return fail(`the range ${range}`, diff.err);
  const names = gitTry([
    'diff', ...RAW_DIFF_FLAGS, '--no-relative', '--name-status', '-z', '-M', '-C', ...copyDetection, range,
  ], gitOptions);
  if (!names.ok) return fail(`the range ${range}`, names.err);
  return {
    diff: diff.out,
    stat: git(['diff', ...RAW_DIFF_FLAGS, '--no-relative', '--stat', range], gitOptions),
    changedFiles: list(git(['diff', ...RAW_DIFF_FLAGS, '--no-relative', '--name-only', '-z', range], gitOptions)),
    untracked: [],
    entries: parseNameStatusZ(names.out),
    error: null,
  };
}
