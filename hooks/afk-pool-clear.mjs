#!/usr/bin/env node
// afk-pool-clear.mjs — plugin-level SessionStart hook for the `clear` source.
//
// A master that keeps a window pool needs to learn that the operator cleared a
// worker window; the peer listing cannot show it. This hook drops one marker,
// naming the window's key, into each active epic that keeps a pool, save the
// one this window is the master of: that marker would only wake its own watcher.
//
// Contract: reads the hook JSON from stdin, never writes stdout, ALWAYS exits 0.
// A fault leaves one bounded stderr line; a missing marker only falls back to
// the master's probes. No-op outside a repository with an active pool.

import { join } from 'node:path';

async function main() {
  // A partially upgraded install must not crash the host before the catch runs.
  const [{ POOL_DIR, activePoolDirs, hookAfkDir, windowKey, writeClearMarker }, { masterOfWindow }, { readStdin }] = await Promise.all([
    import('../lib/pool.mjs'), import('../lib/master-files.mjs'), import('../lib/hook-input.mjs'),
  ]);
  let data;
  try {
    data = JSON.parse(await readStdin()) || {};
  } catch {
    return;
  }
  if (data.source !== 'clear') return;

  const afkDir = hookAfkDir(data.cwd);
  const now = new Date();
  const window = windowKey();
  let own;
  try {
    own = afkDir && masterOfWindow(afkDir, window);
  } catch {
    // An unreadable state file must not cost a worker window its marker.
  }
  const pools = (afkDir ? activePoolDirs(afkDir) : []).filter((pool) => !own || pool !== join(afkDir, 'epics', own.epicId, POOL_DIR));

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
