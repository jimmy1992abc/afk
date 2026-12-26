#!/usr/bin/env node
// afk-master-jobs.mjs — plugin-level Stop hook, for a master that asked to clear
// its own window.
//
// Background commands and scheduled wakeups outlive the clear and wake the new
// conversation, which knows them only from the state file. Only this event says
// which of them run, so the ask is checked against that list here.
//
// Contract: reads the hook JSON from stdin, never writes stdout. Exits 0 where
// no master's ask waits. Otherwise it marks the ask as compared, or a difference
// takes the ask back; exit 2 with the reason on stderr lets the master repair
// it, once for each stop. Without the mark the window is not cleared, so a fault
// here exits 0.

import { existsSync, readFileSync, rmSync } from 'node:fs';

async function main() {
  // A partially upgraded install must not crash the host before the catch runs.
  const [{ MASTER, jobBlockers, requestPath, writeRequest }, { readStdin }] = await Promise.all([
    import('../lib/window-request.mjs'), import('../lib/hook-input.mjs'),
  ]);
  const path = requestPath();
  if (!path || !existsSync(path)) return 0;
  const request = JSON.parse(readFileSync(path, 'utf8'));
  if (request.session !== MASTER) return 0;
  let blockers;
  try {
    blockers = jobBlockers(request, JSON.parse(await readStdin()));
  } catch (error) {
    blockers = [`the running jobs could not be compared (${error.message})`];
  }
  if (!blockers.length) {
    writeRequest(path, { ...request, jobsCompared: true });
    return 0;
  }
  rmSync(path);
  process.stderr.write(['[afk-master] This window stays as it is:', ...blockers].join('\n- ')
    + '\nRepair the state file or the job and ask again with `pool.mjs self-clear master`, or end your turn and go on without a clear.\n');
  return 2;
}

main()
  .then((code) => { process.exitCode = code; })
  .catch((error) => {
    process.stderr.write(`[afk-master-jobs] SKIPPED: ${String(error.message).slice(0, 200)}\n`);
    process.exitCode = 0;
  });
