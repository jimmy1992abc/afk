// The files a continuous master keeps in `.afk/master/` instead of a board: the
// standing guide, and one state file for each epic. Everything here only reads.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { isActiveBoard } from './pool.mjs';
import { grantTime } from './standing.mjs';

export const MASTER_DIR = 'master';
export const GUIDE_FILE = 'guide.md';
export const GUIDE_LIMIT = 15 * 1024;
export const STATE_LIMIT = 20 * 1024;
export const ROUTE = fileURLToPath(new URL('../skills/afk-master/references/continuous.md', import.meta.url));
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

export const writtenAt = (file) => statSync(file.path).mtime;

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
  const lines = guide.text.split('\n');
  // Counted in any spelling: a later withdrawal in another form must not be
  // passed over for the grant above it.
  const at = lines.flatMap((line, i) => (/merge[-\s]word\W*:/i.test(line) ? [i] : []));
  if (!at.length) return no('the guide has no `merge-word:` line');
  if (at.length > 1) return no(`the guide spells \`merge-word:\` on ${at.length} lines`);
  const value = lines[at[0]].match(/^(?:[-*] )?merge-word:(.*)$/)?.[1].trim();
  if (value === undefined) return no(`the line is not in its form: ${lines[at[0]].trim()}`);
  if (!value) return no('the `merge-word:` line says nothing');
  if (/^(?:withdrawn|none)(?!\w)/.test(value)) return no(value);
  const grant = value.match(/^in force(?!\w)(.*)$/)?.[1];
  if (grant === undefined) return no(`the line reads neither in force, withdrawn nor none: ${value}`);
  // A limit on the next line would be cut off from what is printed.
  if (/^(?![-*] |#{1,6} )\s*\S/.test(lines[at[0] + 1] ?? '')) return no(`the line goes on below: ${value}`);
  const time = grantTime(grant);
  if (!time) return no(`the line gives no UTC time in the form YYYY-MM-DD HH:MM UTC: ${value}`);
  if (time.getTime() > now.getTime()) return no(`the line is granted in the future: ${value}`);
  if (!/\p{L}/u.test(grant.split(/\d{4}-\d{2}-\d{2}/)[0])) return no(`the line names no source before its time: ${value}`);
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

const isOutside = (window) => /^outside\b/.test(window);

function sessionFindings(sessions, pool) {
  const live = [];
  const found = [];
  for (const row of sessions) {
    const id = row.Session.match(/^S\d+\b/)?.[0];
    if (!id) found.push(`a row under ## Sessions names no session id (${row.Session || 'blank'})`);
    else if (!isWindow(row.Window)) found.push(`${id} is a live session without a window`);
    else if (!isOutside(row.Window)) live.push({ id, window: row.Window });
  }
  const busy = pool.map((row) => ({ id: row.State.match(/^(?:busy )?(S\d+)\b/)?.[1], window: row.Window })).filter(({ id }) => id);
  const holds = (list, { id, window }) => list.some((other) => other.id === id && other.window === window);
  return [...found,
    ...live.filter((session) => !holds(busy, session)).map(({ id, window }) => `${id} is a live session, but ## Pool does not show ${window} as busy with it`),
    ...busy.filter((window) => !holds(live, window)).map(({ id, window }) => `## Pool shows ${window} busy with ${id}, which is no live session there`)];
}

// `files`: every state file, so that two for one epic or one window show.
export function stateFindings({ name, text, bytes, epicId, window }, files = []) {
  const found = sizeFinding(bytes, STATE_LIMIT);
  const twin = (same) => files.filter((other) => other.name !== name && same(other)).map((other) => other.name);
  if (!epicId) found.push('no `epic-id:` line at the top');
  if (!window) found.push('no `window:` line at the top, so the compaction hook cannot find this master');
  else if (!/^(?:pid:\d+|none)$/.test(window)) found.push(`\`window: ${window}\` is not the key \`pool.mjs key\` prints, so the compaction hook cannot find this master`);
  if (epicId) found.push(...twin((other) => other.epicId === epicId).map((other) => `${other} has the same \`epic-id:\`: one of the two is stale`));
  if (window && window !== 'none') found.push(...twin((other) => other.window === window).map((other) => `${other} has the same \`window:\`: one of the two is stale`));
  const wakeups = rowsOf(text, 'Wakeups', ['When']);
  const pool = rowsOf(text, 'Pool', ['Window', 'State']);
  const sessions = rowsOf(text, 'Sessions', ['Session', 'Window']);
  found.push(...[wakeups, pool, sessions].flatMap(({ problem }) => problem ?? []));
  for (const row of wakeups.rows) {
    if (/^standing\b/.test(row.When) || hasUtcTime(row.When)) continue;
    const what = Object.entries(row).find(([column, value]) => column !== 'When' && value)?.[1] ?? 'no purpose';
    found.push(`the wakeup "${shortened(what)}" names no UTC time (${row.When || 'blank'})`);
  }
  if (!pool.problem && !sessions.problem) found.push(...sessionFindings(sessions.rows, pool.rows));
  return found;
}

const shortened = (text) => (text.length > 60 ? `${text.slice(0, 60)}…` : text);

// An entry goes on until a blank line or the next list item that is no option.
const entriesOf = (section) => section.split('\n').slice(1).join('\n').split(/\n[ \t]*\n|\n(?=(?:[-*]|\d+\.) (?!\W*[a-h][.)](?:\s|\*)))/i).map((entry) => entry.trim()).filter(Boolean);
const isQuestion = (entry) => /\?(?![\w/=&#%])/.test(entry);
const offers = (entry, letter) => new RegExp(`(?<![\\w.])${letter}[.)](?=\\s|\\*)`, 'i').test(entry);

// What a cleared master could no longer find: the answers it owes, and the
// options behind a letter a person may still answer with.
export function openFindings({ text }) {
  const found = [];
  const pending = headerValue(text, 'pending');
  if (!pending) found.push('no `pending:` line at the top of the state file');
  else if (pending !== 'none') found.push(`the state file's \`pending:\` line is not \`none\`: ${shortened(pending)}`);
  const section = sectionOf(text, 'Needs operator');
  if (section === undefined) return [...found, 'no section ## Needs operator'];
  for (const entry of entriesOf(section)) {
    if (isQuestion(entry) && !(offers(entry, 'a') && offers(entry, 'b'))) {
      found.push(`a question under ## Needs operator does not hold its options as \`a.\` and \`b.\`: ${shortened(entry)}`);
    }
  }
  return found;
}

// Both ways: a job the file does not name wakes a cleared master that does not
// know what for, and a wakeup without its job never comes.
export function jobFindings({ text }, { tasks, crons }) {
  const { rows, problem } = rowsOf(text, 'Wakeups', ['When', 'What', 'Job']);
  if (problem) return [problem];
  const jobs = [
    ...tasks.map(({ id, type, command, description }) => ({ id, what: `background ${type} ${id} (${shortened(command ?? description ?? '')})` })),
    ...crons.map(({ id, prompt }) => ({ id, what: `scheduled wakeup ${id} (${shortened(prompt ?? '')})` })),
  ];
  const names = (row, { id }) => row.Job.split(/[^\w-]+/).includes(id);
  return [
    ...jobs.filter((job) => !rows.some((row) => names(row, job))).map(({ what }) => `the ${what} runs, but no row under ## Wakeups names it as its job`),
    ...rows.filter((row) => !jobs.some((job) => names(row, job))).map((row) => `the wakeup "${shortened(row.What)}" (${row.When}) names no job that runs`),
  ];
}
