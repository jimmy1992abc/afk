// Integration tests for the Stop hook that compares a master's jobs with its
// state file: the real script, stdin JSON in, real files.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, test } from 'node:test';

import { JOBS, quietMaster } from './fixtures/quiet-master.mjs';

const HOOK = fileURLToPath(new URL('./afk-master-jobs.mjs', import.meta.url));

const roots = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function setup(change = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'jobs-hook-')));
  roots.push(root);
  const { request } = quietMaster(root);
  const path = join(root, 'window-77.json');
  writeFileSync(path, JSON.stringify({ ...request, ...change }));
  const stop = (payload, env = {}) => spawnSync(process.execPath, [HOOK], {
    input: typeof payload === 'string' ? payload : JSON.stringify({ hook_event_name: 'Stop', ...payload }),
    encoding: 'utf8', env: { ...process.env, CLAUDE_PID: '77', AFK_WINDOW_REQUEST: path, ...env },
  });
  return { path, stop };
}

test('an ask stands while the state file and the running jobs name each other', () => {
  const { path, stop } = setup();
  const before = JSON.parse(readFileSync(path, 'utf8'));
  const r = stop(JOBS);
  assert.deepEqual([r.status, r.stdout, r.stderr], [0, '', '']);
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), { ...before, jobsCompared: true });
});

test('a difference takes the ask back and tells the master why', () => {
  for (const payload of [{ ...JOBS, session_crons: [...JOBS.session_crons, { id: 'c9', prompt: 'x' }] }, { ...JOBS, background_tasks: [] }, {}, 'not json']) {
    const { path, stop } = setup();
    const r = stop(payload);
    assert.equal(r.status, 2, JSON.stringify(payload));
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^\[afk-master\] This window stays as it is:\n- .+\nRepair /);
    assert.equal(existsSync(path), false);
    assert.equal(stop(payload).status, 0, 'without an ask the next stop passes');
  }
});

test('every other stop passes unread', () => {
  const worker = setup({ session: 'S12' });
  assert.equal(worker.stop({}).status, 0);
  assert.equal(JSON.parse(readFileSync(worker.path, 'utf8')).jobsCompared, undefined);
  const { path, stop } = setup();
  assert.equal(stop({}, { CLAUDE_PID: '78' }).status, 0, 'a session started from this one');
  assert.equal(existsSync(path), true);
  writeFileSync(path, '{');
  const broken = stop(JOBS);
  assert.deepEqual([broken.status, broken.stdout], [0, '']);
  assert.match(broken.stderr, /^\[afk-master-jobs\] SKIPPED: /);
});

test('hooks.json runs the hook at each stop', () => {
  const { hooks } = JSON.parse(readFileSync(new URL('./hooks.json', import.meta.url), 'utf8'));
  assert.ok(hooks.Stop.some((group) => group.hooks.some((hook) => hook.command.includes('afk-master-jobs.mjs'))));
});
