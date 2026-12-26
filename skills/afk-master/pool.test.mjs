// The master's pool helper, run as the master runs it: a child process.

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { CLOSE_BLOCK } from '../../lib/close-window.mjs';
import { quietMaster } from '../../hooks/fixtures/quiet-master.mjs';
import { POOL_DIR, writeClearMarker } from '../../lib/pool.mjs';
import { STANDING_KEYS } from '../../lib/standing.mjs';

const HELPER = fileURLToPath(new URL('./pool.mjs', import.meta.url));

function epicDir({ pool = true } = {}) {
  const dir = join(mkdtempSync(join(tmpdir(), 'pool-helper-')), 'e1');
  mkdirSync(dir, { recursive: true });
  if (pool) mkdirSync(join(dir, POOL_DIR), { recursive: true });
  return dir;
}

const env = (extra = {}) => {
  const out = { ...process.env, ...extra };
  for (const [key, value] of Object.entries(out)) if (value === undefined) delete out[key];
  return out;
};
const run = (args, extra) => spawnSync(process.execPath, [HELPER, ...args], { encoding: 'utf8', env: env(extra) });

function runAsync(args) {
  const child = spawn(process.execPath, [HELPER, ...args], { env: env() });
  let stdout = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  const done = new Promise((resolve) => child.on('exit', (status) => resolve({ status, stdout })));
  return { child, done };
}

// A directory with its own `.afk/`, outside any repository.
function project(config) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'pool-project-')));
  mkdirSync(join(dir, '.afk'));
  if (config !== undefined) writeFileSync(join(dir, '.afk', 'config.md'), config);
  return dir;
}
const runIn = (cwd, args) => spawnSync(process.execPath, [HELPER, ...args], { cwd, encoding: 'utf8', env: env({ CLAUDE_PROJECT_DIR: undefined }) });

const cleanup = (epic) => rmSync(join(epic, '..'), { recursive: true, force: true });
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('key prints the window key, or none', () => {
  assert.equal(run(['key'], { CLAUDE_PID: '77' }).stdout, 'pid:77\n');
  const r = run(['key'], { CLAUDE_PID: undefined });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, 'none\n');
});

test('close-block prints the close-window block and nothing else', () => {
  const r = run(['close-block']);
  assert.equal(r.status, 0);
  assert.equal(r.stdout, `${CLOSE_BLOCK}\n`);
  assert.equal(r.stderr, '');
});

test('list names each marker, says when there are none, and says when the pool is closed', () => {
  const epic = epicDir();
  try {
    assert.equal(run(['list', epic]).stdout, 'no markers\n');
    writeClearMarker(join(epic, POOL_DIR), { now: new Date('2026-12-09T09:00:00Z'), sessionId: 's', window: 'pid:5' });
    writeClearMarker(join(epic, POOL_DIR), { now: new Date('2026-12-09T09:01:00Z'), sessionId: 't' });
    const lines = run(['list', epic]).stdout.trim().split('\n');
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^cleared window=pid:5 at=2026-12-09T09:00:00\.000Z file=\S+\.json$/);
    assert.match(lines[1], /^cleared window=unknown at=2026-12-09T09:01:00\.000Z file=\S+\.json$/);
    rmSync(join(epic, POOL_DIR), { recursive: true });
    assert.equal(run(['list', epic]).stdout, `pool closed: ${join(epic, POOL_DIR)}\n`);
  } finally {
    cleanup(epic);
  }
});

test('watch returns at once when a marker is already there', () => {
  const epic = epicDir();
  try {
    writeClearMarker(join(epic, POOL_DIR), { sessionId: 's', window: 'pid:5' });
    const r = run(['watch', epic, '--interval-ms', '20']);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /^cleared window=pid:5 /);
  } finally {
    cleanup(epic);
  }
});

test('watch exits when a marker arrives', async () => {
  const epic = epicDir();
  try {
    const { done } = runAsync(['watch', epic, '--interval-ms', '20']);
    await delay(300);
    writeClearMarker(join(epic, POOL_DIR), { sessionId: 's', window: 'pid:9' });
    const { status, stdout } = await done;
    assert.equal(status, 0);
    assert.match(stdout, /^cleared window=pid:9 /);
  } finally {
    cleanup(epic);
  }
});

test('watch exits with a distinct line when the pool closes', async () => {
  const epic = epicDir();
  try {
    const { done } = runAsync(['watch', epic, '--interval-ms', '20']);
    await delay(300);
    rmSync(join(epic, POOL_DIR), { recursive: true });
    const { status, stdout } = await done;
    assert.equal(status, 0);
    assert.equal(stdout, `pool closed: ${join(epic, POOL_DIR)}\n`);
  } finally {
    cleanup(epic);
  }
});

test('watch expires with a distinct line', () => {
  const epic = epicDir();
  try {
    const r = run(['watch', epic, '--interval-ms', '20', '--max-minutes', '0.005']);
    assert.equal(r.status, 0);
    assert.equal(r.stdout, 'watch expired after 0.005 minutes: re-arm it\n');
  } finally {
    cleanup(epic);
  }
});

test('a bad call exits 2 with usage on stderr', () => {
  for (const args of [[], ['nope'], ['list'], ['watch'], ['watch', '/x', '--interval-ms', '0'], ['watch', '/x', '--max-minutes', 'soon'], ['watch', '/x', '--bogus', '1'], ['close-block', 'extra']]) {
    const r = run(args);
    assert.equal(r.status, 2, JSON.stringify(args));
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /usage: pool\.mjs/);
  }
});

test('standing prints a key as standing with its grant, or says why it does not stand', () => {
  const grant = 'the operator, 2026-12-01 09:00 UTC: prompts bind in every pool of Epic #12';
  const dir = project(`## standing\npool-prompt-binds: on\npool-prompt-binds-grant: ${grant}\nsession-limit: 5\nsesion-limit: 4\n`);
  try {
    const one = runIn(dir, ['standing', 'pool-prompt-binds']);
    assert.equal(one.status, 0);
    assert.equal(one.stdout, `pool-prompt-binds: on — stands\n  grant: ${grant}\n`);
    assert.equal(runIn(dir, ['standing', 'session-limit']).stdout, 'session-limit: 5 — does not stand: no session-limit-grant line\n');
    const all = runIn(dir, ['standing']).stdout;
    for (const key of Object.keys(STANDING_KEYS)) assert.match(all, new RegExp(`^${key}`, 'm'));
    assert.match(all, /^unknown line under ## standing: sesion-limit$/m);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('standing refuses a key it does not know, a place without .afk/ and a config it cannot read', () => {
  const dir = project();
  const bare = realpathSync(mkdtempSync(join(tmpdir(), 'pool-bare-')));
  try {
    assert.equal(runIn(dir, ['standing', 'session-limit']).stdout, 'session-limit — does not stand: unset\n');
    const unknown = runIn(dir, ['standing', 'sesion-limit']);
    assert.equal(unknown.status, 2);
    assert.match(unknown.stderr, /unknown standing key sesion-limit/);
    const outside = runIn(bare, ['standing']);
    assert.equal(outside.status, 1);
    assert.match(outside.stderr, /no \.afk\/ found/);
    mkdirSync(join(dir, '.afk', 'config.md'));
    const unreadable = runIn(dir, ['standing']);
    assert.equal(unreadable.status, 1);
    assert.match(unreadable.stderr, /configuration is unreadable/);
    assert.equal(unreadable.stdout, '');
  } finally {
    for (const path of [dir, bare]) rmSync(path, { recursive: true, force: true });
  }
});

function poolWindow({ config, board = 'state: active\nmaster: M [1]\n\n## Pool\n| w | a | m | pid:77 | busy S12 | — |\n', state = 'complete' } = {}) {
  const grant = 'the operator, 2026-12-01 09:00 UTC: windows look after themselves';
  const dir = project(config ?? `## standing\npool-self-clear: on\npool-self-clear-grant: ${grant}\npool-self-compact: on\npool-self-compact-grant: ${grant}\n`);
  mkdirSync(join(dir, '.afk', 'epics', 'e1', 'prompts'), { recursive: true });
  writeFileSync(join(dir, '.afk', 'epics', 'e1', 'board.md'), board);
  writeFileSync(join(dir, '.afk', 'epics', 'e1', 'prompts', 'S12.md'), 'x\n');
  const ledger = join(dir, 'ledger.md');
  writeFileSync(ledger, `state: ${state}\nprompt: S12.md\n`);
  const request = join(dir, 'data', 'window-77.json');
  const ask = (args, extra = {}) => spawnSync(process.execPath, [HELPER, ...args], { cwd: dir, encoding: 'utf8', env: env({ CLAUDE_PROJECT_DIR: undefined, CLAUDE_PID: '77', AFK_WINDOW_REQUEST: request, ...extra }) });
  return { dir, ledger, request, ask };
}

test('self-clear writes the request, or says what stands in the way', () => {
  const { dir, ledger, request, ask } = poolWindow();
  try {
    const good = ['self-clear', 'S12', '--ledger', 'ledger.md', '--worktree', 'none'];
    const r = ask(good);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'asked: end this turn now with the closing message; the window clears itself 20 seconds later\n');
    assert.deepEqual(JSON.parse(readFileSync(request, 'utf8')), {
      command: 'clear', afkDir: join(dir, '.afk'), session: 'S12', ledger, worktrees: [], window: 'pid:77',
    });
    const gone = ask(['self-clear', 'S12', '--ledger', ledger, '--worktree', 'gone', '--worktree', join(dir, 'x')]);
    assert.equal(gone.status, 0);
    assert.deepEqual(gone.stdout.split('\n').slice(0, 2), ['gone', 'x'].map((name) => `no worktree at ${join(dir, name)}: counted as removed`));
    assert.match(gone.stdout, /^asked: end this turn now with the closing message/m);
    assert.deepEqual(JSON.parse(readFileSync(request, 'utf8')).worktrees, [join(dir, 'gone'), join(dir, 'x')]);
    rmSync(request);

    writeFileSync(ledger, 'state: active\nprompt: S9.md\n');
    const refused = ask(good);
    assert.equal(refused.status, 1);
    assert.equal(refused.stdout, '');
    assert.match(refused.stderr, /^the window stays as it is:\n- the ledger's state is "active".*\n- the ledger does not name S12\n$/);
    assert.equal(existsSync(request), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('self-clear master writes the request with the line to end on, or says what stands in the way', () => {
  const dir = project('');
  try {
    const { afkDir, now } = quietMaster(dir, { writtenAt: new Date() });
    const request = join(dir, 'data', 'window-77.json');
    const ask = (facts, ...args) => spawnSync(process.execPath, [HELPER, 'self-clear', 'master', ...args], { cwd: dir, encoding: 'utf8', env: env({ CLAUDE_PROJECT_DIR: undefined, CLAUDE_PID: '77', AFK_WINDOW_REQUEST: request, AFK_WINDOW_FACTS: facts && JSON.stringify(facts) }) });
    const facts = { tokens: 200_000, arrivedAt: Date.now() - 60_000, spokeAt: Date.now() - 3_600_000 };
    const r = ask(facts);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'asked: end this turn now with the line below as your whole message; the window clears itself 20 seconds later and goes on from its two files\nThis window clears itself now and goes on from its two files.\n');
    assert.deepEqual(JSON.parse(readFileSync(request, 'utf8')), { command: 'clear', afkDir, session: 'master', facts, window: 'pid:77' });
    rmSync(request);
    writeFileSync(now, readFileSync(now, 'utf8').replace('pending: none', 'pending: the go for #7'));
    const refused = ask({ ...facts, tokens: 90_000 });
    assert.equal(refused.status, 1);
    assert.equal(refused.stdout, '');
    assert.match(refused.stderr, /^the window stays as it is:\n- .*the go for #7\n- the conversation holds 90k tokens: .*\n$/);
    assert.match(ask().stderr, /this host does not say it/);
    assert.equal(existsSync(request), false);
    assert.equal(ask(facts, '--ledger', 'l').status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a host without the module is named once, before anything else', () => {
  const { dir, ask } = poolWindow({ config: '' });
  try {
    const r = ask(['self-clear', 'S12', '--ledger', 'ledger.md', '--worktree', 'none'], { AFK_WINDOW_REQUEST: undefined });
    assert.equal(r.status, 1);
    assert.equal(r.stderr, 'the window stays as it is: this host does not run the plugin\'s window module\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('self-compact writes the request with what to keep', () => {
  const { dir, ledger, request, ask } = poolWindow({ state: 'active' });
  const keep = 'branch: feat/x; head: 1a2b3c4; open: none; awaits: CI';
  try {
    const r = ask(['self-compact', '--ledger', ledger, '--keep', keep]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'asked: end this turn now; the conversation is compacted 20 seconds later. Read the ledger again before you act\n');
    assert.deepEqual(JSON.parse(readFileSync(request, 'utf8')), { command: 'compact', afkDir: join(dir, '.afk'), ledger, keep, window: 'pid:77' });
    assert.match(ask(['self-compact', '--ledger', ledger, '--keep', 'all of it']).stderr, /--keep does not name branch:/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('self-clear and self-compact exit 2 on a bad call', () => {
  const { dir, ask } = poolWindow();
  try {
    for (const args of [
      ['self-clear'], ['self-clear', '12', '--ledger', 'l', '--worktree', 'none'], ['self-clear', 'S12', '--worktree', 'none'],
      ['self-clear', 'S12', '--ledger', 'l'], ['self-clear', 'S12', '--ledger', 'l', '--worktree'],
      ['self-clear', 'S12', '--ledger', 'l', '--worktree', 'none', '--worktree', 'x'], ['self-clear', 'S12', '--ledger', 'l', '--ledger', 'm', '--worktree', 'none'],
      ['self-clear', 'S12', '--ledger', 'l', '--worktree', 'none', '--keep', 'x'],
      ['self-compact', '--ledger', 'l'], ['self-compact', '--keep', 'x'], ['self-compact', 'S12', '--ledger', 'l', '--keep', 'x'],
    ]) {
      const r = ask(args);
      assert.equal(r.status, 2, JSON.stringify(args));
      assert.match(r.stderr, /usage: pool\.mjs/);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function masterDir({ guide = 'merge-word: in force — the operator, 2026-12-01 09:00 UTC: every master\n', now = 'epic-id: e1\nwindow: pid:7\n\n## Wakeups\n\n- None\n\n## Pool\n\n- None\n\n## Sessions\n\n- None\n' } = {}) {
  const dir = project('');
  mkdirSync(join(dir, '.afk', 'master'), { recursive: true });
  for (const [name, text] of [['guide.md', guide], ['now.md', now]]) if (text) writeFileSync(join(dir, '.afk', 'master', name), text);
  const before = () => readdirSync(join(dir, '.afk', 'master')).map((name) => readFileSync(join(dir, '.afk', 'master', name), 'utf8'));
  return { dir, before, state: (...args) => spawnSync(process.execPath, [HELPER, 'state', ...args], { cwd: dir, encoding: 'utf8', env: env({ CLAUDE_PROJECT_DIR: undefined }) }) };
}

test('state prints each file\'s size and the merge word, and writes nothing', () => {
  const { dir, before, state } = masterDir();
  try {
    const files = before();
    const r = state();
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'guide.md: 0.1 of 15 KB\nmerge word: in force — the operator, 2026-12-01 09:00 UTC: every master\nnow.md (e1): 0.1 of 20 KB\n');
    assert.deepEqual(before(), files);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a withdrawn merge word in the guide stops the next go', () => {
  for (const [guide, reason] of [
    ['merge-word: withdrawn — the operator, 2026-12-26 10:00 UTC\n', 'withdrawn — the operator, 2026-12-26 10:00 UTC'],
    ['# Guide\n', 'the guide has no `merge-word:` line'],
    ['', 'no guide at .afk/master/guide.md'],
  ]) {
    const { dir, state } = masterDir({ guide });
    try {
      const { stdout } = state();
      assert.ok(stdout.includes(`merge word: give no go: ${reason}\n`), stdout);
      assert.doesNotMatch(stdout, /merge word: in force/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('a master without a state file of its own still reads the merge word', () => {
  const { dir, state } = masterDir({ now: '' });
  try {
    const r = state();
    assert.deepEqual([r.status, r.stdout.split('\n')[1]], [0, 'merge word: in force — the operator, 2026-12-01 09:00 UTC: every master']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('state exits 1 with each finding on its own line', () => {
  const { dir, state } = masterDir({
    guide: `merge-word: none\n${'x'.repeat(15 * 1024)}`,
    now: 'epic-id: e1\nwindow: pid:7\n\n## Wakeups\n\n| When | What |\n| --- | --- |\n| tomorrow | look at CI |\n\n## Pool\n\n| Window | State |\n| --- | --- |\n| w1 | busy S4 |\n\n## Sessions\n\n- None\n',
  });
  try {
    const r = state();
    assert.equal(r.status, 1);
    assert.deepEqual(r.stdout.trimEnd().split('\n').slice(3), [
      '- guide.md: 15.0 KB, over its limit of 15 KB: trim it before new work',
      '- now.md: the wakeup "look at CI" names no UTC time (tomorrow)',
      '- now.md: ## Pool shows w1 busy with S4, which is no live session there',
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('state says where no continuous master keeps its files, and refuses an argument', () => {
  const dir = project('');
  try {
    const run = (...args) => spawnSync(process.execPath, [HELPER, 'state', ...args], { cwd: dir, encoding: 'utf8', env: env({ CLAUDE_PROJECT_DIR: undefined }) });
    assert.deepEqual([run().status, run().stderr], [1, 'no guide and no state file in .afk/master/: no continuous master keeps its files here\n']);
    assert.equal(run('e1').status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
