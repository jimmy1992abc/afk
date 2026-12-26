#!/usr/bin/env node
// The master's window-pool helper.
//   key                 this window's key, read the way the clear hook reads it
//   list  <epic-dir>    the clear markers waiting in that epic's pool
//   watch <epic-dir>    block until a marker arrives, the pool closes or the watch expires
//   close-block         the close-window block, so a window never writes it from memory
//   state               a continuous master's two files: sizes, the merge word, and what is out of form
//   standing [<key>]    which operator rulings under `## standing` stand, and why another does not
//   self-clear S<n>     ask that this finished window clears itself after the closing message
//   self-clear master   ask that a continuous master's window clears itself and goes on from its two files
//   self-compact        ask that this waiting window compacts its conversation after this turn
// Every exit prints one distinct line per outcome; a bad call exits 2, a source
// it cannot read exits 1.

import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { CLOSE_BLOCK } from '../../lib/close-window.mjs';
import { GUIDE_LIMIT, STATE_LIMIT, guideFindings, inKb, mergeWord, readGuide, readStateFiles, stateFindings } from '../../lib/master-files.mjs';
import { POOL_DIR, hookAfkDir, listClearMarkers, windowKey } from '../../lib/pool.mjs';
import { STANDING_KEYS, readStanding } from '../../lib/standing.mjs';
import { MASTER, MASTER_CLEAR_LINE, WAIT_SECONDS, blockersOf, factsOf, requestPath, writeRequest } from '../../lib/window-request.mjs';

const USAGE = [
  'usage: pool.mjs key | close-block | state | standing [<key>] | list <epic-dir> | watch <epic-dir> [--interval-ms N] [--max-minutes M]',
  '       pool.mjs self-clear S<n> --ledger <path> --worktree <path> [--worktree <path>]... | --worktree none',
  '       pool.mjs self-clear master',
  '       pool.mjs self-compact --ledger <path> --keep "branch: <name>; head: <sha>; open: <findings or none>; awaits: <what>"',
].join('\n');
const DEFAULT_INTERVAL_MS = 2000;
const DEFAULT_MAX_MINUTES = 720;

function usage(reason) {
  process.stderr.write(`${reason}\n${USAGE}\n`);
  process.exit(2);
}

function describe(markers, pool) {
  if (markers === null) return `pool closed: ${pool}`;
  if (!markers.length) return 'no markers';
  return markers.map((m) => (m.error
    ? `unreadable file=${m.file}: ${m.error}`
    : `cleared window=${m.window || 'unknown'} at=${m.clearedAt} file=${m.file}`)).join('\n');
}

function fail(reason) {
  process.stderr.write(`${reason}\n`);
  process.exit(1);
}

function describeRuling({ key, value, grant, stands, reason }) {
  const name = value ? `${key}: ${value}` : key;
  return stands ? `${name} — stands\n  grant: ${grant}` : `${name} — does not stand: ${reason}`;
}

function standing(key) {
  if (key !== undefined && !Object.hasOwn(STANDING_KEYS, key)) usage(`unknown standing key ${key}`);
  const afkDir = hookAfkDir(process.cwd());
  if (!afkDir) fail('no .afk/ found from this directory');
  let read;
  try {
    read = readStanding(join(afkDir, 'config.md'));
  } catch (error) {
    fail(error.message);
  }
  const lines = read.rulings.filter((ruling) => key === undefined || ruling.key === key).map(describeRuling);
  if (key === undefined) lines.push(...read.unknown.map((line) => `unknown line under ## standing: ${line}`));
  return lines.join('\n');
}

// The findings make the exit status, so nobody has to read the sizes for them.
function state() {
  const afkDir = hookAfkDir(process.cwd());
  if (!afkDir) fail('no .afk/ found from this directory');
  const lines = [];
  const findings = [];
  try {
    const files = readStateFiles(afkDir);
    const guide = readGuide(afkDir);
    if (!guide && !files.length) fail('no guide and no state file in .afk/master/: no continuous master keeps its files here');
    if (guide) {
      lines.push(`${guide.name}: ${inKb(guide.bytes)} of ${GUIDE_LIMIT / 1024} KB`);
      findings.push(...guideFindings(guide).map((finding) => `- ${guide.name}: ${finding}`));
    }
    const word = mergeWord(afkDir);
    lines.push(`merge word: ${word.inForce ? word.value : `give no go: ${word.reason}`}`);
    for (const file of files) {
      lines.push(`${file.name} (${file.epicId || 'no epic'}): ${inKb(file.bytes)} of ${STATE_LIMIT / 1024} KB`);
      findings.push(...stateFindings(file, files).map((finding) => `- ${file.name}: ${finding}`));
    }
  } catch (error) {
    fail(error.message);
  }
  process.stdout.write(`${[...lines, ...findings].join('\n')}\n`);
  process.exitCode = findings.length ? 1 : 0;
}

// Each `--name value` pair, in order; only `many` may come more than once.
function parsePairs(args, names, many = '') {
  const found = Object.fromEntries(names.map((name) => [name, []]));
  for (let i = 0; i < args.length; i += 2) {
    const name = args[i].replace(/^--/, '');
    if (!args[i].startsWith('--') || !names.includes(name)) usage(`unknown option ${args[i]}`);
    if (!args[i + 1]?.trim()) usage(`${args[i]} needs a value`);
    if (found[name].length && name !== many) usage(`${args[i]} is given twice`);
    found[name].push(args[i + 1]);
  }
  for (const name of names) if (!found[name].length) usage(`--${name} is missing`);
  return found;
}

// The operator hears once why a window stays; the worker repairs what it can.
function ask(request) {
  const path = requestPath();
  if (!path) fail('the window stays as it is: this host does not run the plugin\'s window module');
  const afkDir = hookAfkDir(process.cwd());
  if (!afkDir) fail('the window stays as it is: no .afk/ found from this directory');
  const { command, ...rest } = request;
  const whole = { command, afkDir, ...rest, window: windowKey() };
  let blockers;
  try {
    blockers = blockersOf(whole);
  } catch (error) {
    blockers = [error.message];
  }
  if (blockers.length) fail(['the window stays as it is:', ...blockers].join('\n- '));
  writeRequest(path, whole);
}

function selfClear(session, args) {
  if (session === MASTER) {
    if (args.length) usage('self-clear master takes no options');
    ask({ command: 'clear', session, facts: factsOf() });
    return `asked: end this turn now with the line below as your whole message; the window clears itself ${WAIT_SECONDS} seconds later and goes on from its two files\n${MASTER_CLEAR_LINE}`;
  }
  if (!/^S\d+$/.test(session ?? '')) usage('self-clear needs the session id, S<n>, or master');
  const { ledger: [ledger], worktree } = parsePairs(args, ['ledger', 'worktree'], 'worktree');
  if (worktree.length > 1 && worktree.includes('none')) usage('--worktree none stands alone');
  const worktrees = worktree[0] === 'none' ? [] : worktree.map((path) => resolve(path));
  ask({ command: 'clear', session, ledger: resolve(ledger), worktrees });
  return [...worktrees.filter((path) => !existsSync(path)).map((path) => `no worktree at ${path}: counted as removed`),
    `asked: end this turn now with the closing message; the window clears itself ${WAIT_SECONDS} seconds later`].join('\n');
}

function selfCompact(args) {
  const { ledger: [ledger], keep: [keep] } = parsePairs(args, ['ledger', 'keep']);
  ask({ command: 'compact', ledger: resolve(ledger), keep });
  return `asked: end this turn now; the conversation is compacted ${WAIT_SECONDS} seconds later. Read the ledger again before you act`;
}

function parseWatch(args) {
  const options = { interval: DEFAULT_INTERVAL_MS, maxMinutes: DEFAULT_MAX_MINUTES };
  for (let i = 0; i < args.length; i += 2) {
    const value = Number(args[i + 1]);
    if (!(Number.isFinite(value) && value > 0)) usage(`bad value for ${args[i]}`);
    if (args[i] === '--interval-ms') options.interval = value;
    else if (args[i] === '--max-minutes') options.maxMinutes = value;
    else usage(`unknown option ${args[i]}`);
  }
  return options;
}

async function watch(pool, { interval, maxMinutes }) {
  const deadline = Date.now() + maxMinutes * 60000;
  for (;;) {
    const markers = listClearMarkers(pool);
    if (markers === null || markers.length) return describe(markers, pool);
    if (Date.now() >= deadline) return `watch expired after ${maxMinutes} minutes: re-arm it`;
    await new Promise((resolve) => setTimeout(resolve, Math.min(interval, Math.max(1, deadline - Date.now()))));
  }
}

const [command, target, ...rest] = process.argv.slice(2);
if (command === 'key') {
  process.stdout.write(`${windowKey() || 'none'}\n`);
} else if (command === 'close-block') {
  if (target !== undefined || rest.length) usage('close-block takes no arguments');
  process.stdout.write(`${CLOSE_BLOCK}\n`);
} else if (command === 'state') {
  if (target !== undefined) usage('state takes no arguments');
  state();
} else if (command === 'standing') {
  if (rest.length) usage('standing takes one key at most');
  process.stdout.write(`${standing(target)}\n`);
} else if (command === 'self-clear') {
  process.stdout.write(`${selfClear(target, rest)}\n`);
} else if (command === 'self-compact') {
  process.stdout.write(`${selfCompact(process.argv.slice(3))}\n`);
} else if (command === 'list' || command === 'watch') {
  if (!target) usage(`${command} needs the epic directory`);
  const pool = join(target, POOL_DIR);
  if (command === 'list') {
    if (rest.length) usage('list takes no options');
    process.stdout.write(`${describe(listClearMarkers(pool), pool)}\n`);
  } else {
    process.stdout.write(`${await watch(pool, parseWatch(rest))}\n`);
  }
} else {
  usage(command ? `unknown command ${command}` : 'no command');
}
