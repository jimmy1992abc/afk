// What a window asks of the plugin's window module — to clear itself, or to
// compact its conversation — and everything that must hold before it runs. The
// checks run when a worker asks and again right before the host acts.

import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { endsWithClose, findClosing } from './close-window.mjs';
import { gitTry } from './gate/git.mjs';
import { stateOfEpic } from './master-files.mjs';
import { isActiveBoard, windowKey } from './pool.mjs';
import { deliberateYield, parseLedger } from './resume/detect.mjs';
import { standingKey } from './standing.mjs';

export const WAIT_SECONDS = 20;

// The module sets the variable, so its absence means that no module runs here.
// A session started from this one inherits it, but not the window's process id.
export function requestPath(env = process.env) {
  const path = String(env.AFK_WINDOW_REQUEST ?? '');
  const pid = windowKey(env).replace('pid:', '');
  return pid && basename(path) === `window-${pid}.json` ? path : '';
}

export function writeRequest(path, request) {
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.tmp`;
  writeFileSync(temp, `${JSON.stringify(request)}\n`, 'utf8');
  renameSync(temp, path);
}

// Removed before it is parsed: a file nobody can read must not wait for the
// next turn.
export function takeRequest(path) {
  const text = readFileSync(path, 'utf8');
  rmSync(path);
  return JSON.parse(text);
}

function keyBlocker(afkDir, key, now) {
  const ruling = standingKey(join(afkDir, 'config.md'), key, now);
  if (!ruling.stands) return `${key} does not stand: ${ruling.reason}`;
  return ruling.value === 'on' ? '' : `${key} stands at ${ruling.value}`;
}

const header = (board) => board.split(/^## /m)[0];
const hasMaster = (board) => /^master:[ \t]*(?!none\b)[^\s—-]/im.test(header(board));

function listsWindow(board, window) {
  const pool = board.split(/^(?=## )/m).find((part) => /^## Pool[ \t]*$/m.test(part)) ?? '';
  return pool.split('\n').some((line) => line.startsWith('|')
    && line.split('|').some((cell) => cell.trim().replace(/^`/, '').match(/^pid:\d+/)?.[0] === window));
}

function poolBlocker({ afkDir, session, window }) {
  if (!window) return 'this host shows no window key';
  const epics = join(afkDir, 'epics');
  const boards = !existsSync(epics) ? [] : readdirSync(epics)
    .filter((name) => existsSync(join(epics, name, 'prompts', `${session}.md`)) && existsSync(join(epics, name, 'board.md')))
    .map((name) => ({ name, board: readFileSync(join(epics, name, 'board.md'), 'utf8').replace(/\r\n/g, '\n') }))
    .filter(({ board }) => isActiveBoard(board));
  if (!boards.length) return `no active epic holds prompts/${session}.md`;
  // A continuous master keeps the table in its state file.
  const poolOf = ({ name, board }) => stateOfEpic(afkDir, name)?.text ?? board;
  return boards.some((epic) => hasMaster(epic.board) && listsWindow(poolOf(epic), window)) ? ''
    : `no active epic with prompts/${session}.md has a master and this window (${window}) under ## Pool`;
}

const NOT_HANDED_OVER = 'the ledger has no Handoff block of reason rotation or yield as new as its heartbeat';

function clearBlockers(request, now) {
  const { afkDir, session, ledger, worktrees } = request;
  const found = [keyBlocker(afkDir, 'pool-self-clear', now), poolBlocker(request)];
  if (!existsSync(ledger)) return [...found, `no ledger at ${ledger}`];
  const text = readFileSync(ledger, 'utf8');
  const { state } = parseLedger(text);
  const handedOver = deliberateYield(text, now) !== null;
  if (state !== 'complete' && !handedOver) found.push(`the ledger's state is "${state}", not "complete", and ${NOT_HANDED_OVER}`);
  if (!new RegExp(`\\b${session}\\b`).test(text)) found.push(`the ledger does not name ${session}`);
  for (const worktree of worktrees) {
    if (!existsSync(worktree)) continue;
    const status = gitTry(['status', '--porcelain', '--untracked-files=normal'], { cwd: worktree });
    if (!status.ok) found.push(`cannot read the state of ${worktree} (${status.err.split('\n')[0]})`);
    else if (status.out && !handedOver) found.push(`${worktree} has uncommitted changes, and ${NOT_HANDED_OVER}`);
  }
  return found;
}

const KEEP_PARTS = Object.freeze({ branch: /\bbranch:[ \t]*[^\s;]/, head: /\bhead:[ \t]*[0-9a-f]{7,40}\b/, open: /\bopen:[ \t]*[^\s;]/, awaits: /\bawaits:[ \t]*[^\s;]/ });

function compactBlockers({ afkDir, ledger, keep }, now) {
  const found = [keyBlocker(afkDir, 'pool-self-compact', now)];
  if (!existsSync(ledger)) found.push(`no ledger at ${ledger}`);
  else {
    const { state } = parseLedger(readFileSync(ledger, 'utf8'));
    if (state !== 'active') found.push(`the ledger's state is "${state}", not "active"`);
  }
  const missing = Object.keys(KEEP_PARTS).filter((part) => !KEEP_PARTS[part].test(keep));
  if (missing.length) found.push(`--keep does not name ${missing.map((part) => `${part}:`).join(', ')}`);
  return found;
}

const BLOCKERS = { clear: clearBlockers, compact: compactBlockers };

// Every reason against the request now, in plain words; none means it may run.
export function blockersOf(request, now = new Date()) {
  return BLOCKERS[request.command](request, now).filter(Boolean);
}

// For the module, after the turn that asked and again when the wait is over:
// the command to run, or why the window stays as it is.
export function decide(request, answer, now = new Date()) {
  if (!Object.hasOwn(BLOCKERS, request?.command ?? '')) return { keep: 'unknown request' };
  if (request.command === 'clear') {
    const closing = findClosing(answer);
    if (closing?.kind !== 'session' || closing.id !== request.session || !endsWithClose(answer, closing)) {
      return { keep: `the turn did not end with the closing message of ${request.session}` };
    }
  }
  const [blocker] = blockersOf(request, now);
  if (blocker) return { keep: blocker };
  if (request.command === 'clear') return { command: 'clear', args: '' };
  const keep = `ledger: ${request.ledger}; ${request.keep}`.replace(/\s+/g, ' ').trim();
  return { command: 'compact', args: `Keep these facts word for word: ${keep}. Say that the first step after this is to read that ledger again before acting.` };
}
