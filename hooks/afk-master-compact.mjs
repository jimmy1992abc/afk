#!/usr/bin/env node
// afk-master-compact.mjs — plugin-level hook around a compaction and a clear.
//
// A continuous master's epic lives in two files, not in its conversation. Before
// a compaction (PreCompact) this hook asks the summary for what the state file
// does not hold yet, because no hook can have the file written first. After it
// (SessionStart, source `compact`) it names the two files and the next step.
// After a clear (source `clear`) it does so where `master-self-clear` stands at
// on: a wakeup or a message that comes first brings only its own text.
//
// Contract: reads the hook JSON from stdin, speaks only in the window that an
// active epic's state file names, never blocks a compaction and ALWAYS exits 0.
// A fault leaves one bounded stderr line.

import { existsSync } from 'node:fs';
import { join } from 'node:path';

function beforeText(file) {
  return `This window is recorded as the continuous master of epic ${file.epicId}. Its state file, ${file.path}, is read again right after this compaction. `
    + 'End the summary with a section headed "Not yet in the state file": one line, with its source and time, for each message, decision, approval, promise, session change and wakeup of this conversation that came after the last write to that file. Write "None" there when nothing did.';
}

const filesText = (file, guide, written) => [
  `- guide: ${guide}${existsSync(guide) ? '' : ' (missing)'}`,
  `- state: ${file.path}, last written ${written.toISOString().replace(/\.\d+Z$/, 'Z')}`,
];

function afterText(file, files, route) {
  return [
    `[afk-master] This window is recorded as the continuous master of epic ${file.epicId}. The epic is in these files, not in the summary:`,
    ...files,
    `Read both whole before anything else, and then do what "After a compaction" says in ${route}. If this window was given other work since, say so and leave the files alone.`,
  ].join('\n');
}

function clearedText(file, files, route) {
  return [
    `[afk-master] This window was cleared. It is recorded as the continuous master of epic ${file.epicId}, and the epic is in these files:`,
    ...files,
    `Read both whole before anything else, also before you act on a notice or a message, and then do what "After a clear of its own" says in ${route}. If the operator gives this window other work, say so and leave the files alone.`,
  ].join('\n');
}

async function main() {
  // A partially upgraded install must not crash the host before the catch runs.
  const [{ hookAfkDir, windowKey }, { ROUTE, guidePath, masterOfWindow, writtenAt }, { standingKey }, { readStdin }] = await Promise.all([
    import('../lib/pool.mjs'), import('../lib/master-files.mjs'), import('../lib/standing.mjs'), import('../lib/hook-input.mjs'),
  ]);
  let data;
  try {
    data = JSON.parse(await readStdin()) || {};
  } catch {
    process.stderr.write('[afk-master-compact] SKIPPED: hook input is not JSON\n');
    return;
  }
  const event = data.hook_event_name;
  const cleared = event === 'SessionStart' && data.source === 'clear';
  if (event !== 'PreCompact' && !cleared && !(event === 'SessionStart' && data.source === 'compact')) return;
  // A subagent compacts in the master's process and is not the master.
  if (data.agent_id) return;

  const afkDir = hookAfkDir(data.cwd);
  const file = afkDir ? masterOfWindow(afkDir, windowKey()) : null;
  if (!file) return;
  if (cleared) {
    const { stands, value } = standingKey(join(afkDir, 'config.md'), 'master-self-clear');
    if (!stands || value !== 'on') return;
  }
  const files = () => filesText(file, guidePath(afkDir), writtenAt(file));
  const output = event === 'PreCompact' ? beforeText(file) : JSON.stringify({
    hookSpecificOutput: { hookEventName: event, additionalContext: (cleared ? clearedText : afterText)(file, files(), ROUTE) },
  });
  // A forced process.exit() can truncate a write that is still pending.
  await new Promise((resolve, reject) => {
    process.stdout.write(output, (error) => (error ? reject(error) : resolve()));
  });
}

main()
  .catch((error) => {
    process.stderr.write(`[afk-master-compact] SKIPPED: hook dependency or execution failure (${error.code || error.name || 'unknown'})\n`);
  })
  .finally(() => process.exit(0));
