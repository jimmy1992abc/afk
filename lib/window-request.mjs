// What a window asks of the plugin's window module — to clear itself, or to
// compact its conversation — and everything that must hold before it runs. The
// checks run when a session asks and again right before the host acts.

import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { endsWithClose, findClosing } from './close-window.mjs';
import { gitTry } from './gate/git.mjs';
import { ROUTE, guideFindings, guidePath, jobFindings, masterOfWindow, openFindings, readGuide, readStateFiles, stateFindings, stateOfEpic, writtenAt } from './master-files.mjs';
import { isActiveBoard, windowKey } from './pool.mjs';
import { deliberateYield, parseLedger } from './resume/detect.mjs';
import { standingKey } from './standing.mjs';

export const WAIT_SECONDS = 20;
export const MASTER = 'master';
// The whole last message of the turn: what a person should still read stands in
// the state file, and the first turn after the clear posts it.
export const MASTER_CLEAR_LINE = 'This window clears itself now and goes on from its two files.';
// Below it, starting again costs more than the smaller conversation saves.
export const LEAST_TOKENS = 150_000;
const PERSON_MINUTES = 30;

// The module sets the variable, so its absence means that no module runs here.
// A session started from this one inherits it, but not the window's process id.
export function requestPath(env = process.env) {
  const path = String(env.AFK_WINDOW_REQUEST ?? '');
  const pid = windowKey(env).replace('pid:', '');
  return pid && basename(path) === `window-${pid}.json` ? path : '';
}

// What the module last saw of this conversation, `{}` where it told nothing.
export function factsOf(env = process.env) {
  try {
    return JSON.parse(env.AFK_WINDOW_FACTS) ?? {};
  } catch {
    return {};
  }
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

function factBlockers({ tokens, arrivedAt, spokeAt }, file, now) {
  const found = [];
  if (!Number.isFinite(tokens)) found.push('the size of this conversation is not known: no turn has ended here yet, or this host does not say it');
  else if (tokens < LEAST_TOKENS) found.push(`the conversation holds ${Math.round(tokens / 1000)}k tokens: under ${LEAST_TOKENS / 1000}k a clear costs more than it saves`);
  if (!Number.isFinite(arrivedAt)) found.push('this host does not say when the last message arrived');
  else if (writtenAt(file).getTime() <= arrivedAt) found.push(`a message arrived after the last write to ${file.name}`);
  if (!Number.isFinite(spokeAt)) found.push('this host does not say when a person last wrote here');
  else if (now.getTime() - spokeAt < PERSON_MINUTES * 60000) found.push(`a person wrote here less than ${PERSON_MINUTES} minutes ago`);
  return found;
}

const notNamed = (window) => `no active epic's state file names this window (${window}) as its master's`;

function masterBlockers({ afkDir, window, facts = {} }, now) {
  const found = [keyBlocker(afkDir, 'master-self-clear', now)];
  if (!window) return [...found, 'this host shows no window key'];
  const file = masterOfWindow(afkDir, window);
  if (!file) return [...found, notNamed(window)];
  const guide = readGuide(afkDir);
  if (!guide) found.push(`no guide at ${guidePath(afkDir)}`);
  const form = [...(guide ? guideFindings(guide) : []), ...stateFindings(file, readStateFiles(afkDir))];
  if (form.length) found.push(`\`pool.mjs state\` names something to repair: ${form[0]}`);
  return [...found, ...openFindings(file), ...factBlockers(facts, file, now)];
}

// Asked at the end of the turn, when the host says what still runs. The hook
// that asks marks the request, so that a hook that did not run lets nothing pass.
export function jobBlockers({ afkDir, window }, { background_tasks: tasks, session_crons: crons }) {
  if (!Array.isArray(tasks) || !Array.isArray(crons)) return ['this host does not say which background commands and wakeups run'];
  const file = masterOfWindow(afkDir, window);
  return file ? jobFindings(file, { tasks, crons }) : [notNamed(window)];
}

// For the first turn of the cleared window, which knows nothing else.
const goOnText = ({ afkDir, window }) => {
  const file = masterOfWindow(afkDir, window);
  return `This window cleared itself. Go on as the continuous master of epic ${file.epicId}: read ${guidePath(afkDir)} and ${file.path} whole, and then do what "After a clear of its own" says in ${ROUTE}.`;
};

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

const BLOCKERS = {
  clear: (request, now) => (request.session === MASTER ? masterBlockers : clearBlockers)(request, now),
  compact: compactBlockers,
};

// Every reason against the request now, in plain words; none means it may run.
export function blockersOf(request, now = new Date()) {
  return BLOCKERS[request.command](request, now).filter(Boolean);
}

// For the module, after the turn that asked and again when the wait is over:
// the command to run and what to say after it, or why the window stays as it is.
export function decide(request, answer, now = new Date()) {
  if (!Object.hasOwn(BLOCKERS, request?.command ?? '')) return { keep: 'unknown request' };
  const own = request.command === 'clear' && request.session === MASTER;
  if (own) {
    if (answer.trim() !== MASTER_CLEAR_LINE) return { keep: 'the turn did not end with the line for a clear alone' };
  } else if (request.command === 'clear') {
    const closing = findClosing(answer);
    if (closing?.kind !== 'session' || closing.id !== request.session || !endsWithClose(answer, closing)) {
      return { keep: `the turn did not end with the closing message of ${request.session}` };
    }
  }
  const [blocker] = blockersOf(request, now);
  if (blocker) return { keep: blocker };
  if (own && !request.jobsCompared) return { keep: 'the running jobs were not compared with the state file' };
  if (own) return { command: 'clear', args: '', then: goOnText(request) };
  if (request.command === 'clear') return { command: 'clear', args: '' };
  const keep = `ledger: ${request.ledger}; ${request.keep}`.replace(/\s+/g, ' ').trim();
  return { command: 'compact', args: `Keep these facts word for word: ${keep}. Say that the first step after this is to read that ledger again before acting.` };
}
