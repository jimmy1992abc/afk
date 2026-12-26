// What lets a window clear or compact itself: every check against real files
// and real repositories.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';

import { CLOSE_BLOCK } from './close-window.mjs';
import { FACTS, JOBS, STATE, WRITTEN, quietMaster } from '../hooks/fixtures/quiet-master.mjs';
import { LEAST_TOKENS, MASTER_CLEAR_LINE, WAIT_SECONDS, blockersOf, decide, factsOf, jobBlockers, requestPath, takeRequest, writeRequest } from './window-request.mjs';

const NOW = new Date('2026-12-26T10:00:00Z');
const GRANT = 'the operator, 2026-12-26 09:00 UTC: finished windows clear themselves';
const ON = `## standing\npool-self-clear: on\npool-self-clear-grant: ${GRANT}\npool-self-compact: on\npool-self-compact-grant: ${GRANT}\n`;
const BOARD = `epic-id: e1
state: active
master: Master [67c855]

## Pool

| Window | Address | Model | Key | State | Last session |
| --- | --- | --- | --- | --- | --- |
| w1 | w1 [aa] | standard | pid:771 (from the host) | busy S11 | S9 |
| w2 | w2 [bb] | standard | pid:77 (from the host) | busy S12 | — |
`;
const LEDGER = 'run-id: r1\nstate: complete\nheartbeat: 2026-12-26T09:59:00Z\nprompt: .afk/epics/e1/prompts/S12.md\n';
const HANDOFF = '\n## Handoff\nreason: yield\nwritten: 2026-12-26T09:59:30Z\nnext-action: the operator picks the option\n';
const KEEP = 'branch: feat/x; head: 1a2b3c4; open: none; awaits: the test run of 1a2b3c4';
const CLOSING = `Done.\n\nS12 a subject is finalised.\n\n${CLOSE_BLOCK}`;

const roots = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function setup({ config = ON, board = BOARD, ledger = LEDGER } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'window-request-')));
  roots.push(root);
  const afkDir = join(root, '.afk');
  mkdirSync(join(afkDir, 'epics', 'e1', 'prompts'), { recursive: true });
  mkdirSync(join(afkDir, 'runs', 'r1'), { recursive: true });
  writeFileSync(join(afkDir, 'config.md'), config);
  writeFileSync(join(afkDir, 'epics', 'e1', 'board.md'), board);
  writeFileSync(join(afkDir, 'epics', 'e1', 'prompts', 'S12.md'), '/afk #1\n');
  const path = join(afkDir, 'runs', 'r1', 'ledger.md');
  writeFileSync(path, ledger);
  return { root, clear: { command: 'clear', afkDir, session: 'S12', ledger: path, worktrees: [], window: 'pid:77' }, compact: { command: 'compact', afkDir, ledger: path, keep: KEEP, window: 'pid:77' } };
}

function repo(root, name = 'tree') {
  const dir = join(root, name);
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, stdio: 'pipe' });
  mkdirSync(dir);
  git('init', '-q');
  writeFileSync(join(dir, 'a'), '1\n');
  git('add', 'a');
  git('commit', '-q', '-m', 'a');
  return dir;
}

const blocked = (request, pattern, label = '') => {
  const found = blockersOf(request, NOW);
  assert.equal(found.length, 1, `${label}: ${JSON.stringify(found)}`);
  assert.match(found[0], pattern, label);
};

test('a finished session in a pool window may clear it', () => {
  assert.deepEqual(blockersOf(setup().clear, NOW), []);
});

test('the key must stand at on', () => {
  for (const [config, pattern] of [
    ['', /^pool-self-clear does not stand: unset$/],
    ['## standing\npool-self-clear: on\n', /no pool-self-clear-grant line/],
    [`## standing\npool-self-clear: off\npool-self-clear-grant: ${GRANT}\n`, /^pool-self-clear stands at off$/],
    [`## standing\npool-self-compact: on\npool-self-compact-grant: ${GRANT}\n`, /^pool-self-clear does not stand: unset$/],
  ]) blocked(setup({ config }).clear, pattern, config);
});

test('a window without a master, or outside the pool, is never cleared', () => {
  const other = /^no active epic with prompts\/S12\.md has a master and this window \(pid:77\) under ## Pool$/;
  blocked(setup({ board: BOARD.replace(/^master:.*$/m, 'master:') }).clear, other, 'no master');
  blocked(setup({ board: BOARD.replace(/^master:.*$/m, 'master: none') }).clear, other, 'master none');
  blocked(setup({ board: BOARD.replace('pid:77 ', 'pid:78 ') }).clear, other, 'another window; pid:771 is not pid:77');
  blocked(setup({ board: `${BOARD.replace('pid:77 ', 'unknown ')}\n## Notes\n| pid:77 | x |\n` }).clear, other, 'the key outside the pool table');
  blocked(setup({ board: BOARD.replace('state: active', 'state: complete') }).clear, /^no active epic holds prompts\/S12\.md$/, 'epic closed');
  blocked({ ...setup({ ledger: LEDGER.replace('S12', 'S13') }).clear, session: 'S13' }, /^no active epic holds prompts\/S13\.md$/, 'unknown session');
  blocked({ ...setup().clear, window: '' }, /^this host shows no window key$/, 'no key');
});

test('a continuous master\'s pool table is read from its state file, not from the board', () => {
  const [header, pool] = [BOARD.split('## Pool')[0], `## Pool${BOARD.split('## Pool')[1]}`];
  const split = (states, board = header) => {
    const { clear } = setup({ board });
    mkdirSync(join(clear.afkDir, 'master'));
    for (const [name, text] of Object.entries(states)) writeFileSync(join(clear.afkDir, 'master', name), text);
    return clear;
  };
  assert.deepEqual(blockersOf(split({ 'now.md': `epic-id: e1\n\n${pool}` }), NOW), []);
  assert.deepEqual(blockersOf(split({ 'now.md': `epic-id: e0\n\n${pool.replace('pid:77 ', 'pid:78 ')}`, 'now-e1.md': `epic-id: e1\n\n${pool}` }), NOW), []);
  const other = /has a master and this window \(pid:77\) under ## Pool$/;
  blocked(split({ 'now.md': `epic-id: e1\n\n${pool.replace('pid:77 ', 'pid:78 ')}` }, BOARD), other, 'a table left on the board no longer counts');
  blocked(split({ 'now.md': `epic-id: e2\n\n${pool}` }), other, 'the state of another epic');
});

test('the ledger must be written: complete, or stopped with a handover', () => {
  assert.deepEqual(blockersOf(setup({ ledger: LEDGER.replace('complete', 'active') + HANDOFF }).clear, NOW), []);
  for (const [handoff, label] of [
    ['', 'none'],
    [HANDOFF.replace('yield', 'compaction'), 'the writer went on'],
    [HANDOFF.replace('yield', 'auto-pause'), 'a host paused the run'],
    [HANDOFF.replace('09:59:30', '09:58:00'), 'older than the heartbeat'],
    [HANDOFF.replace('09:59:30', '10:01:00'), 'still to come'],
  ]) blocked(setup({ ledger: LEDGER.replace('complete', 'active') + handoff }).clear, /^the ledger's state is "active", not "complete", and the ledger has no Handoff block of reason rotation or yield as new as its heartbeat$/, label);
  assert.deepEqual(blockersOf(setup({ ledger: LEDGER.replace('complete', 'active') + HANDOFF.replace('yield', 'rotation') }).clear, NOW), []);
  blocked(setup({ ledger: LEDGER.replace('state: complete', '- state: complete') }).clear, /state is "", not "complete"/);
  blocked(setup({ ledger: LEDGER.replace('S12.md', 'S1.md') }).clear, /^the ledger does not name S12$/);
  const { clear } = setup();
  blocked({ ...clear, ledger: join(clear.afkDir, 'runs', 'none', 'ledger.md') }, /^no ledger at /);
});

test('each worktree is gone, clean, or handed over', () => {
  const { root, clear } = setup();
  const dir = repo(root);
  const request = { ...clear, worktrees: [join(root, 'removed'), dir] };
  assert.deepEqual(blockersOf(request, NOW), []);
  writeFileSync(join(dir, 'new'), 'x\n');
  blocked(request, /tree has uncommitted changes, and the ledger has no Handoff block/, 'untracked file');
  writeFileSync(clear.ledger, LEDGER + HANDOFF.replace('yield', 'compaction'));
  blocked(request, /tree has uncommitted changes, and the ledger has no Handoff block/, 'kept by its writer');
  writeFileSync(clear.ledger, LEDGER + HANDOFF);
  assert.deepEqual(blockersOf(request, NOW), []);
  mkdirSync(join(root, 'plain'));
  blocked({ ...clear, worktrees: [join(root, 'plain')] }, /^cannot read the state of .*plain/, 'no repository');
});

test('a compaction needs its own key, a run that goes on, and what to keep', () => {
  const run = LEDGER.replace('complete', 'active');
  assert.deepEqual(blockersOf(setup({ ledger: run }).compact, NOW), []);
  blocked(setup({ ledger: run, config: `## standing\npool-self-clear: on\npool-self-clear-grant: ${GRANT}\n` }).compact, /^pool-self-compact does not stand: unset$/);
  blocked(setup().compact, /^the ledger's state is "complete", not "active"$/);
  for (const [keep, missing] of [
    [KEEP.replace('branch: feat/x; ', ''), 'branch'],
    [KEEP.replace('1a2b3c4;', 'none;'), 'head'],
    [KEEP.replace('open: none', 'open:'), 'open'],
    [KEEP.replace(/; awaits.*/, ''), 'awaits'],
  ]) blocked({ ...setup({ ledger: run }).compact, keep }, new RegExp(`^--keep does not name ${missing}:`), missing);
});

test('a request path is taken only from a host that names this window', () => {
  assert.equal(requestPath({ AFK_WINDOW_REQUEST: '/data/window-77.json', CLAUDE_PID: '77' }), '/data/window-77.json');
  assert.equal(requestPath({ CLAUDE_PID: '77' }), '');
  assert.equal(requestPath({ AFK_WINDOW_REQUEST: '/data/window-77.json', CLAUDE_PID: '78' }), '', 'inherited from the session that started this one');
  assert.equal(requestPath({ AFK_WINDOW_REQUEST: '/data/window-77.json' }), '');
});

test('a request is written whole, and read once', () => {
  const { root, clear } = setup();
  const path = join(root, 'data', 'window-77.json');
  writeRequest(path, clear);
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), clear);
  assert.deepEqual(takeRequest(path), clear);
  assert.throws(() => takeRequest(path), /ENOENT/);
  writeFileSync(path, '{');
  assert.throws(() => takeRequest(path), SyntaxError);
  assert.equal(existsSync(path), false);
});

test('the clear runs only after the closing message of that session', () => {
  const { clear } = setup();
  assert.deepEqual(decide(clear, CLOSING, NOW), { command: 'clear', args: '' });
  assert.deepEqual(decide(clear, CLOSING.replace('finalised', 'stopped at its checkpoint'), NOW), { command: 'clear', args: '' });
  for (const [answer, label] of [
    ['Done.', 'no closing line'],
    [CLOSING.replace('S12', 'S13'), 'another session'],
    [`${CLOSING}\n\nOne more thing.`, 'text after the block'],
    [CLOSING.replace('You can close', 'You may close'), 'an altered block'],
    [`e1: this master is finished.\n\n${CLOSE_BLOCK}`, 'the master\'s own close'],
  ]) assert.match(decide(clear, answer, NOW).keep, /^the turn did not end with the closing message of S12$/, label);
});

test('what stands in the way is read again at the moment of the clear', () => {
  const { clear } = setup();
  writeFileSync(join(clear.afkDir, 'config.md'), '');
  assert.deepEqual(decide(clear, CLOSING, NOW), { keep: 'pool-self-clear does not stand: unset' });
});

test('a compaction tells the summary what to keep and to read the ledger again', () => {
  const { compact } = setup({ ledger: LEDGER.replace('complete', 'active') });
  const { command, args } = decide({ ...compact, keep: `${KEEP}\n` }, 'Waiting for the test run.', NOW);
  assert.equal(command, 'compact');
  assert.ok(args.includes(`ledger: ${compact.ledger}; ${KEEP}`), args);
  assert.match(args, /read that ledger again before acting/);
  assert.ok(!args.includes('\n'));
});

test('an unknown request is kept', () => {
  assert.match(decide({ command: 'exit' }, CLOSING, NOW).keep, /unknown request/);
  assert.match(decide(null, CLOSING, NOW).keep, /unknown request/);
  assert.equal(WAIT_SECONDS, 20);
});

const master = (options) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'window-master-')));
  roots.push(root);
  return quietMaster(root, options);
};

test('a master at a quiet point may clear its own window', () => {
  assert.deepEqual(blockersOf(master().request, NOW), []);
});

test('a master\'s clear has its own key', () => {
  blocked(master({ config: '' }).request, /^master-self-clear does not stand: unset$/);
  blocked(master({ config: ON }).request, /^master-self-clear does not stand: unset$/, 'the workers\' key is not this one');
  const { clear } = setup({ config: `## standing\nmaster-self-clear: on\nmaster-self-clear-grant: ${GRANT}\n` });
  blocked(clear, /^pool-self-clear does not stand: unset$/, 'nor this one the workers\'');
});

test('only the window its state file names is a master\'s, with both files in form', () => {
  const none = /^no active epic's state file names this window \(pid:7\d\) as its master's$/;
  blocked({ ...master().request, window: 'pid:78' }, none, 'another window');
  blocked(master({ board: 'complete' }).request, none, 'epic closed');
  blocked({ ...master().request, window: '' }, /^this host shows no window key$/);
  blocked(master({ guide: '' }).request, /^no guide at .*guide\.md$/);
  blocked(master({ state: STATE.replace('12:06Z', 'soon') }).request, /^`pool\.mjs state` names something to repair: the wakeup "stall check" names no UTC time/);
  blocked(master({ state: STATE.replace('pending: none', 'pending: the go for #7') }).request, /`pending:` line is not `none`: the go for #7$/);
});

test('a master\'s window is quiet by what the module saw', () => {
  const quiet = (facts, writtenAt) => ({ ...master({ writtenAt }).request, facts: { ...FACTS, ...facts } });
  blocked(quiet({ tokens: LEAST_TOKENS - 1 }), /under 150k a clear costs more than it saves$/);
  assert.deepEqual(blockersOf(quiet({ tokens: LEAST_TOKENS }), NOW), []);
  blocked(quiet({ arrivedAt: WRITTEN.getTime() + 1 }), /^a message arrived after the last write to now\.md$/);
  blocked(quiet({ spokeAt: NOW.getTime() - 29 * 60000 }), /^a person wrote here less than 30 minutes ago$/);
  assert.deepEqual(blockersOf(quiet({ spokeAt: NOW.getTime() - 30 * 60000 }), NOW), []);
  blocked(quiet({ spokeAt: undefined }), /^this host does not say when a person last wrote here$/);
  assert.equal(blockersOf({ ...master().request, facts: undefined }, NOW).length, 3, 'a host that says nothing');
});

test('what the module saw is read from its variable', () => {
  assert.deepEqual(factsOf({ AFK_WINDOW_FACTS: JSON.stringify(FACTS) }), FACTS);
  for (const value of [undefined, '', '{', 'null']) assert.deepEqual(factsOf({ AFK_WINDOW_FACTS: value }), {});
});

test('a master\'s clear needs its line as the whole message, and says how the next turn goes on', () => {
  const { request: asked, now, afkDir } = master();
  const request = { ...asked, jobsCompared: true };
  const { then, ...rest } = decide(request, `${MASTER_CLEAR_LINE}\n`, NOW);
  assert.deepEqual(rest, { command: 'clear', args: '' });
  for (const path of [now, join(afkDir, 'master', 'guide.md')]) assert.ok(then.includes(path));
  const route = then.match(/says in (.*)\.$/)[1];
  assert.match(readFileSync(route, 'utf8'), /^## After a clear of its own$/m);
  for (const answer of ['', `May the fix land?\n\n${MASTER_CLEAR_LINE}`, `${MASTER_CLEAR_LINE}\nDone.`, CLOSING]) {
    assert.deepEqual(decide(request, answer, NOW), { keep: 'the turn did not end with the line for a clear alone' });
  }
  assert.deepEqual(decide(asked, MASTER_CLEAR_LINE, NOW), { keep: 'the running jobs were not compared with the state file' });
  writeFileSync(join(afkDir, 'config.md'), '');
  assert.deepEqual(decide(request, MASTER_CLEAR_LINE, NOW), { keep: 'master-self-clear does not stand: unset' });
});

test('the jobs are compared only where the host lists both kinds', () => {
  const { request } = master();
  assert.deepEqual(jobBlockers(request, JOBS), []);
  assert.equal(jobBlockers(request, { ...JOBS, session_crons: [] }).length, 1);
  assert.match(jobBlockers({ ...request, window: 'pid:78' }, JOBS)[0] ?? 'nothing', /^no active epic's state file names this window/);
  for (const missing of ['background_tasks', 'session_crons']) {
    assert.deepEqual(jobBlockers(request, { ...JOBS, [missing]: undefined }), ['this host does not say which background commands and wakeups run']);
  }
});
