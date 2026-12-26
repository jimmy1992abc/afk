// The master's pool helper, run as the master runs it: a child process.

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { CLOSE_BLOCK } from '../../lib/close-window.mjs';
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

test('standing prints a key as standing with its grant and id, or says why it does not stand', () => {
  const grant = 'the operator, 2026-12-01 09:00 UTC: prompts bind in every pool';
  const dir = project(`## standing\npool-prompt-binds: on\npool-prompt-binds-grant: ${grant}\nsession-limit: 5\nsesion-limit: 4\n`);
  try {
    const one = runIn(dir, ['standing', 'pool-prompt-binds']);
    assert.equal(one.status, 0);
    assert.match(one.stdout, new RegExp(`^pool-prompt-binds: on — stands, id pool-prompt-binds@[0-9a-f]{8}\\n  grant: ${grant}\\n$`));
    assert.equal(runIn(dir, ['standing', 'session-limit']).stdout, 'session-limit: 5 — does not stand: no session-limit-grant line\n');
    assert.equal(runIn(dir, ['standing', 'gate-waiver']).stdout, 'gate-waiver — does not stand: unset\n');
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
