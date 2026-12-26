#!/usr/bin/env node
// The master's window-pool helper.
//   key                 this window's key, read the way the clear hook reads it
//   list  <epic-dir>    the clear markers waiting in that epic's pool
//   watch <epic-dir>    block until a marker arrives, the pool closes or the watch expires
//   close-block         the close-window block, so a window never writes it from memory
//   standing [<key>]    which operator rulings under `## standing` stand, and why another does not
// Every exit prints one distinct line per outcome; a bad call exits 2, a source
// it cannot read exits 1.

import { join } from 'node:path';

import { CLOSE_BLOCK } from '../../lib/close-window.mjs';
import { POOL_DIR, hookAfkDir, listClearMarkers, windowKey } from '../../lib/pool.mjs';
import { STANDING_KEYS, readStanding } from '../../lib/standing.mjs';

const USAGE = 'usage: pool.mjs key | close-block | standing [<key>] | list <epic-dir> | watch <epic-dir> [--interval-ms N] [--max-minutes M]';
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

function describeRuling({ key, value, grant, stands, id, reason }) {
  const name = value ? `${key}: ${value}` : key;
  return stands ? `${name} — stands, id ${id}\n  grant: ${grant}` : `${name} — does not stand: ${reason}`;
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
} else if (command === 'standing') {
  if (rest.length) usage('standing takes one key at most');
  process.stdout.write(`${standing(target)}\n`);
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
