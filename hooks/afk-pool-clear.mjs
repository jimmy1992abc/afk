#!/usr/bin/env node
// afk-pool-clear.mjs — plugin-level SessionStart hook for the `clear` source.
//
// A master that keeps a window pool needs to learn that the operator cleared a
// worker window; the peer listing cannot show it. This hook drops one marker,
// naming the window's key, into each active epic that keeps a pool.
//
// Contract: reads the hook JSON from stdin, never writes stdout, ALWAYS exits 0.
// A fault leaves one bounded stderr line; a missing marker only falls back to
// the master's probes. No-op outside a repository with an active pool.

import { existsSync } from 'node:fs';
import { join } from 'node:path';

async function readStdin() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  return raw;
}

async function main() {
  // A partially upgraded install must not crash the host before the catch runs.
  const [{ mainWorktree }, { activePoolDirs, windowKey, writeClearMarker }] = await Promise.all([
    import('../lib/gate/git.mjs'), import('../lib/pool.mjs'),
  ]);
  let data;
  try {
    data = JSON.parse(await readStdin()) || {};
  } catch {
    return;
  }
  if (data.source !== 'clear') return;

  // The first candidate inside an afk repository decides, so a clear is never
  // credited to another repository's pool; a later one only stands in for a
  // worktree its housekeeping already removed.
  const candidates = [data.cwd, process.env.CLAUDE_PROJECT_DIR, process.cwd()]
    .filter((value, index, all) => typeof value === 'string' && value && all.indexOf(value) === index);
  let pools = [];
  for (const cwd of candidates) {
    if (!existsSync(cwd)) continue;
    const afkDir = join(mainWorktree({ cwd }) || cwd, '.afk');
    if (!existsSync(afkDir)) continue;
    pools = activePoolDirs(afkDir);
    break;
  }

  const now = new Date();
  const window = windowKey();
  const failures = [];
  for (const pool of pools) {
    try {
      writeClearMarker(pool, { now, sessionId: data.session_id, window, cwd: data.cwd || '' });
    } catch (error) {
      failures.push(error.code || error.name || 'unknown');
    }
  }
  if (failures.length) {
    process.stderr.write(`[afk-pool-clear] SKIPPED: ${failures.length} of ${pools.length} pool marker(s) not written (${failures[0]})\n`);
  }
}

main()
  .catch((error) => {
    process.stderr.write(`[afk-pool-clear] SKIPPED: hook dependency or execution failure (${error.code || error.name || 'unknown'})\n`);
  })
  .finally(() => process.exit(0));
