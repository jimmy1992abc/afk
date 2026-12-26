// Integration tests for the clear hook: the real script, stdin JSON in, nothing
// out, always exit 0, against real temporary git repositories.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { listClearMarkers } from '../lib/pool.mjs';

const HOOK = fileURLToPath(new URL('./afk-pool-clear.mjs', import.meta.url));
const HOOKS_JSON = fileURLToPath(new URL('./hooks.json', import.meta.url));

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}

function initRepo() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'pool-hook-')));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.email', 'test@example.com');
  git(dir, 'config', 'user.name', 'Test');
  writeFileSync(join(dir, 'a.txt'), 'x\n');
  git(dir, 'add', '.');
  git(dir, 'commit', '-qm', 'init');
  return dir;
}

function epic(root, id, { state = 'active', pool = true } = {}) {
  const dir = join(root, '.afk', 'epics', id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'board.md'), `epic-id: ${id}\nstate: ${state}\nmaster: m\n\n## Policy\n\n- None\n`);
  if (pool) mkdirSync(join(dir, 'pool'), { recursive: true });
  return join(dir, 'pool');
}

// The hook runs from a directory outside any repository and without the host's
// project variable, so no fallback can reach a real .afk/.
const OUTSIDE = realpathSync(mkdtempSync(join(tmpdir(), 'pool-hook-outside-')));

function runHook(payload, env = {}) {
  const input = typeof payload === 'string' ? payload : JSON.stringify({ hook_event_name: 'SessionStart', session_id: 'sess-1', ...payload });
  const childEnv = { ...process.env, CLAUDE_PID: '4242', CLAUDE_PROJECT_DIR: undefined, ...env };
  for (const [key, value] of Object.entries(childEnv)) if (value === undefined) delete childEnv[key];
  return spawnSync(process.execPath, [HOOK], { input, encoding: 'utf8', env: childEnv, cwd: OUTSIDE });
}

const cleanup = (...dirs) => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); };

test('a clear writes one keyed marker in the active pool and prints nothing', () => {
  const root = initRepo();
  try {
    const pool = epic(root, 'e1');
    const r = runHook({ source: 'clear', cwd: root });
    assert.equal(r.status, 0);
    assert.equal(r.stdout, '');
    assert.equal(r.stderr, '');
    const markers = listClearMarkers(pool);
    assert.equal(markers.length, 1);
    assert.equal(markers[0].window, 'pid:4242');
    assert.equal(markers[0].sessionId, 'sess-1');
    assert.equal(JSON.parse(readFileSync(markers[0].path, 'utf8')).cwd, root);
  } finally {
    cleanup(root);
  }
});

test('only the clear source writes a marker', () => {
  const root = initRepo();
  try {
    const pool = epic(root, 'e1');
    for (const source of ['startup', 'resume', 'compact', undefined]) {
      const r = runHook({ source, cwd: root });
      assert.equal(r.status, 0);
      assert.equal(r.stdout, '');
    }
    assert.deepEqual(listClearMarkers(pool), []);
  } finally {
    cleanup(root);
  }
});

test('no marker for a complete board, an epic without a pool, or a repository without .afk', () => {
  const root = initRepo();
  const bare = initRepo();
  try {
    const done = epic(root, 'done', { state: 'complete' });
    epic(root, 'plain', { pool: false });
    assert.equal(runHook({ source: 'clear', cwd: root }).status, 0);
    assert.deepEqual(listClearMarkers(done), []);
    assert.equal(listClearMarkers(join(root, '.afk', 'epics', 'plain', 'pool')), null, 'the hook never creates a pool');
    const r = runHook({ source: 'clear', cwd: bare });
    assert.equal(r.status, 0);
    assert.equal(r.stdout + r.stderr, '');
  } finally {
    cleanup(root, bare);
  }
});

test('every active pool in the repository gets the marker', () => {
  const root = initRepo();
  try {
    const one = epic(root, 'e1');
    const two = epic(root, 'e2');
    runHook({ source: 'clear', cwd: root });
    assert.equal(listClearMarkers(one).length, 1);
    assert.equal(listClearMarkers(two).length, 1);
  } finally {
    cleanup(root);
  }
});

test('a clear in a linked worktree lands in the main tree\'s pool', () => {
  const root = initRepo();
  const linked = join(realpathSync(tmpdir()), `pool-hook-linked-${process.pid}-${Date.now()}`);
  try {
    const pool = epic(root, 'e1');
    git(root, 'worktree', 'add', '-q', linked, '-b', 'feature');
    runHook({ source: 'clear', cwd: linked });
    assert.equal(listClearMarkers(pool).length, 1);
  } finally {
    cleanup(linked, root);
  }
});

test('a cwd that is gone falls back to the project directory', () => {
  const root = initRepo();
  try {
    const pool = epic(root, 'e1');
    runHook({ source: 'clear', cwd: join(root, 'removed-worktree') }, { CLAUDE_PROJECT_DIR: root });
    assert.equal(listClearMarkers(pool).length, 1);
  } finally {
    cleanup(root);
  }
});

test('a clear in an afk repository without a pool is never credited to the project directory\'s pool', () => {
  const here = initRepo();
  const other = initRepo();
  try {
    epic(here, 'plain', { pool: false });
    const pool = epic(other, 'e1');
    runHook({ source: 'clear', cwd: here }, { CLAUDE_PROJECT_DIR: other });
    assert.deepEqual(listClearMarkers(pool), []);
  } finally {
    cleanup(here, other);
  }
});

test('a cwd outside any afk repository falls through to the project directory', () => {
  const root = initRepo();
  try {
    const pool = epic(root, 'e1');
    runHook({ source: 'clear', cwd: OUTSIDE }, { CLAUDE_PROJECT_DIR: root });
    assert.equal(listClearMarkers(pool).length, 1);
  } finally {
    cleanup(root);
  }
});

test('without CLAUDE_PID the marker has no window key', () => {
  const root = initRepo();
  try {
    const pool = epic(root, 'e1');
    runHook({ source: 'clear', cwd: root }, { CLAUDE_PID: undefined });
    assert.equal(listClearMarkers(pool)[0].window, null);
  } finally {
    cleanup(root);
  }
});

test('malformed input exits 0 and writes nothing', () => {
  const r = runHook('not json');
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
});

test('a write fault exits 0 with one bounded stderr line and no stdout', () => {
  const root = initRepo();
  try {
    const pool = epic(root, 'e1');
    writeFileSync(join(pool, 'cleared'), 'a file where the marker directory belongs');
    const r = runHook({ source: 'clear', cwd: root });
    assert.equal(r.status, 0);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^\[afk-pool-clear\] SKIPPED: /);
    assert.equal(r.stderr.trim().split('\n').length, 1);
  } finally {
    cleanup(root);
  }
});

test('the plugin registers the hook for the clear source only', () => {
  const hooks = JSON.parse(readFileSync(HOOKS_JSON, 'utf8')).hooks.SessionStart;
  const entry = hooks.find((h) => h.hooks.some((x) => x.command.includes('afk-pool-clear.mjs')));
  assert.ok(entry, 'clear hook registered');
  assert.equal(entry.matcher, 'clear');
  assert.equal(entry.hooks.length, 1);
  assert.equal(entry.hooks[0].command, 'node "${CLAUDE_PLUGIN_ROOT}/hooks/afk-pool-clear.mjs"');
  assert.ok(entry.hooks[0].timeout <= 10);
});

test.after(() => cleanup(OUTSIDE));

test('a master\'s own window leaves no marker in its own pool, and every other pool still gets one', () => {
  const root = initRepo();
  try {
    const [own, other] = [epic(root, 'e1'), epic(root, 'e2')];
    const now = join(root, '.afk', 'master', 'now.md');
    mkdirSync(join(root, '.afk', 'master'));
    writeFileSync(now, 'epic-id: e1\nwindow: pid:4242\n');
    assert.equal(runHook({ source: 'clear', cwd: root }).stderr, '');
    assert.deepEqual([listClearMarkers(own).length, listClearMarkers(other).length], [0, 1]);
    runHook({ source: 'clear', cwd: root }, { CLAUDE_PID: '4243' });
    assert.deepEqual([listClearMarkers(own).length, listClearMarkers(other).length], [1, 2]);
    rmSync(now);
    mkdirSync(now);
    runHook({ source: 'clear', cwd: root });
    assert.equal(listClearMarkers(own).length, 2, 'an unreadable state file costs no marker');
  } finally {
    cleanup(root);
  }
});
