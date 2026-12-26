// The files a continuous master keeps in `.afk/master/` instead of a board: the
// standing guide, and one state file for each epic. Everything here only reads.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { isActiveBoard } from './pool.mjs';
import { grantTime } from './standing.mjs';

export const MASTER_DIR = 'master';
export const GUIDE_FILE = 'guide.md';
export const GUIDE_LIMIT = 15 * 1024;
export const STATE_LIMIT = 20 * 1024;
const STATE_FILE = /^now(?:-[^/]+)?\.md$/;

export const inKb = (bytes) => (bytes / 1024).toFixed(1);
const plain = (value) => value.trim().replace(/^`(.*)`$/, '$1');

function readFile(dir, name) {
  const raw = readFileSync(join(dir, name));
  return { name, path: join(dir, name), bytes: raw.length, text: raw.toString('utf8').replace(/\r\n/g, '\n') };
}

function headerValue(text, key) {
  const found = text.split(/^## /m)[0].match(new RegExp(`^${key}:[ \\t]*(.*)$`, 'm'));
  return found ? plain(found[1]) : '';
}

export const guidePath = (afkDir) => join(afkDir, MASTER_DIR, GUIDE_FILE);

export function readGuide(afkDir) {
  return existsSync(guidePath(afkDir)) ? readFile(join(afkDir, MASTER_DIR), GUIDE_FILE) : null;
}

export function readStateFiles(afkDir) {
  const dir = join(afkDir, MASTER_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => STATE_FILE.test(name)).sort().map((name) => {
    const file = readFile(dir, name);
    return { ...file, epicId: headerValue(file.text, 'epic-id'), window: headerValue(file.text, 'window') };
  });
}

export function stateOfEpic(afkDir, epicId) {
  return readStateFiles(afkDir).find((file) => file.epicId === epicId) ?? null;
}

// The state file of the master in this window, or null for every other window.
export function masterOfWindow(afkDir, window) {
  if (!window) return null;
  return readStateFiles(afkDir).find((file) => {
    if (file.window !== window || !file.epicId) return false;
    const board = join(afkDir, 'epics', file.epicId, 'board.md');
    return existsSync(board) && isActiveBoard(readFileSync(board, 'utf8'));
  }) ?? null;
}

// Whatever is not one whole line that grants it is no merge word.
export function mergeWord(afkDir, now = new Date()) {
  const no = (reason) => ({ inForce: false, reason });
  let guide;
  try {
    guide = readGuide(afkDir);
  } catch (error) {
    return no(`the guide cannot be read (${error.code ?? error.message})`);
  }
  if (!guide) return no(`no guide at .afk/${MASTER_DIR}/${GUIDE_FILE}`);
  const lines = [...guide.text.matchAll(/^(?:[-*] )?merge-word:[ \t]*(.*)$/gm)].map((line) => line[1].trim());
  // The first of two lines would win in silence, also over a later withdrawal.
  if (lines.length > 1) return no(`the guide has ${lines.length} \`merge-word:\` lines`);
  const value = lines[0];
  if (!value) return no('the guide has no `merge-word:` line');
  if (/^(?:withdrawn|none)(?!\w)/.test(value)) return no(value);
  const source = value.match(/^in force(?!\w)(.*)$/)?.[1];
  if (source === undefined) return no(`the line reads neither in force, withdrawn nor none: ${value}`);
  const time = grantTime(source);
  if (!time) return no(`the line gives no UTC time in the form YYYY-MM-DD HH:MM UTC: ${value}`);
  if (time.getTime() > now.getTime()) return no(`the line is granted in the future: ${value}`);
  if (!/\p{L}/u.test(source.replace(/\d{4}-\d{2}-\d{2}\S*|\d{2}:\d{2}\S*|UTC/g, ''))) return no(`the line names no source: ${value}`);
  return { inForce: true, value };
}

function sectionOf(text, name) {
  return text.split(/^(?=## )/m).find((part) => part.split('\n', 1)[0].trimEnd() === `## ${name}`);
}

// Rows of the section's table by column name, or why they cannot be read.
function rowsOf(text, name, columns) {
  const section = sectionOf(text, name);
  if (section === undefined) return { rows: [], problem: `no section ## ${name}` };
  const [head, , ...body] = section.split('\n').filter((line) => line.startsWith('|'))
    .map((line) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(plain));
  if (!head && /^- None[ \t]*$/m.test(section)) return { rows: [] };
  if (!head || columns.some((column) => !head.includes(column))) {
    return { rows: [], problem: `## ${name} has no table with the columns ${columns.join(', ')}` };
  }
  return { rows: body.filter((cells) => cells.some(Boolean)).map((cells) => Object.fromEntries(head.map((column, i) => [column, cells[i] ?? '']))) };
}

function sizeFinding(bytes, limit) {
  return bytes > limit ? [`${inKb(bytes)} KB, over its limit of ${limit / 1024} KB: trim it before new work`] : [];
}

export const guideFindings = (guide) => sizeFinding(guide.bytes, GUIDE_LIMIT);

const hasUtcTime = (when) => /(?<!\d)\d{4}-\d{2}-\d{2}(?!\d)/.test(when) && /(?<!\d)\d{2}:\d{2}(?::\d{2})?(?:Z| ?UTC)(?!\w)/.test(when);
const isWindow = (name) => /[^\s—-]/.test(name);

function sessionFindings(sessions, pool) {
  const live = [];
  const found = [];
  for (const row of sessions) {
    const id = row.Session.match(/^S\d+\b/)?.[0];
    if (!id) found.push(`a row under ## Sessions names no session id (${row.Session || 'blank'})`);
    else if (!isWindow(row.Window)) found.push(`${id} is a live session without a window`);
    else live.push({ id, window: row.Window });
  }
  const busy = pool.map((row) => ({ id: row.State.match(/^(?:busy )?(S\d+)\b/)?.[1], window: row.Window })).filter(({ id }) => id);
  const holds = (list, { id, window }) => list.some((other) => other.id === id && other.window === window);
  return [...found,
    ...live.filter((session) => !holds(busy, session)).map(({ id, window }) => `${id} is a live session, but ## Pool does not show ${window} as busy with it`),
    ...busy.filter((window) => !holds(live, window)).map(({ id, window }) => `## Pool shows ${window} busy with ${id}, which is no live session there`)];
}

export function stateFindings({ text, bytes, epicId, window }) {
  const found = sizeFinding(bytes, STATE_LIMIT);
  if (!epicId) found.push('no `epic-id:` line at the top');
  if (!window) found.push('no `window:` line at the top, so the compaction hook cannot find this master');
  const wakeups = rowsOf(text, 'Wakeups', ['When']);
  const pool = rowsOf(text, 'Pool', ['Window', 'State']);
  const sessions = rowsOf(text, 'Sessions', ['Session', 'Window']);
  found.push(...[wakeups, pool, sessions].flatMap(({ problem }) => problem ?? []));
  for (const row of wakeups.rows) {
    if (/^standing\b/.test(row.When) || hasUtcTime(row.When)) continue;
    const what = Object.entries(row).find(([column, value]) => column !== 'When' && value)?.[1] ?? 'no purpose';
    found.push(`the wakeup "${what.length > 60 ? `${what.slice(0, 60)}…` : what}" names no UTC time (${row.When || 'blank'})`);
  }
  if (!pool.problem && !sessions.problem) found.push(...sessionFindings(sessions.rows, pool.rows));
  return found;
}
