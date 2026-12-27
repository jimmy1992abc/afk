// Integration tests for the compaction hook: the real script, stdin JSON in,
// text for the summary or for the next turn out, always exit 0.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, test } from 'node:test';

import { CONFIG, quietMaster } from './fixtures/quiet-master.mjs';

const HOOK = fileURLToPath(new URL('./afk-master-compact.mjs', import.meta.url));
const HOOKS_JSON = fileURLToPath(new URL('./hooks.json', import.meta.url));
const ROUTE = fileURLToPath(new URL('../skills/afk-master/references/continuous.md', import.meta.url));
// The hook runs outside any repository, so no fallback can reach a real .afk/.
const OUTSIDE = realpathSync(mkdtempSync(join(tmpdir(), 'compact-hook-outside-')));

const roots = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function setup({ board = 'active', window = 'pid:77', guide = true } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'compact-hook-')));
  roots.push(root);
  const master = join(root, '.afk', 'master');
  mkdirSync(master, { recursive: true });
  mkdirSync(join(root, '.afk', 'epics', 'e1'), { recursive: true });
  writeFileSync(join(root, '.afk', 'epics', 'e1', 'board.md'), `epic-id: e1\nstate: ${board}\nmaster: m\n`);
  if (guide) writeFileSync(join(master, 'guide.md'), 'merge-word: none\n');
  const now = join(master, 'now.md');
  writeFileSync(now, `epic-id: e1\nwindow: ${window}\n`);
  utimesSync(now, new Date('2026-12-26T10:00:00Z'), new Date('2026-12-26T10:00:00Z'));
  return { root, master, now };
}

function run(payload, env = {}) {
  const input = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const childEnv = { ...process.env, CLAUDE_PID: '77', CLAUDE_PROJECT_DIR: undefined, ...env };
  for (const [key, value] of Object.entries(childEnv)) if (value === undefined) delete childEnv[key];
  const r = spawnSync(process.execPath, [HOOK], { input, encoding: 'utf8', env: childEnv, cwd: OUTSIDE });
  assert.equal(r.status, 0, 'a hook never breaks the host');
  return r;
}

const after = (cwd, more = {}) => ({ hook_event_name: 'SessionStart', source: 'compact', cwd, ...more });
const before = (cwd, more = {}) => ({ hook_event_name: 'PreCompact', trigger: 'auto', cwd, ...more });

test('after a compaction the master\'s window is told its two files and the next step', () => {
  const { root, master, now } = setup();
  const r = run(after(root));
  assert.equal(r.stderr, '');
  const { hookSpecificOutput: out } = JSON.parse(r.stdout);
  assert.equal(out.hookEventName, 'SessionStart');
  assert.match(out.additionalContext, /recorded as the continuous master of epic e1/);
  assert.ok(out.additionalContext.includes(`- guide: ${join(master, 'guide.md')}\n- state: ${now}, last written 2026-12-26T10:00:00Z\n`), out.additionalContext);
  assert.ok(out.additionalContext.includes(ROUTE), 'the rules are reachable after the skill\'s own text is gone');
  assert.match(readFileSync(ROUTE, 'utf8'), /^## After a compaction$/m);
});

test('a missing guide is said, not hidden', () => {
  const { root } = setup({ guide: false });
  assert.match(JSON.parse(run(after(root)).stdout).hookSpecificOutput.additionalContext, /guide\.md \(missing\)/);
});

test('before a compaction the summary is asked for what the state file does not hold yet', () => {
  const { root, master, now } = setup();
  const files = () => readdirSync(master).map((name) => [name, readFileSync(join(master, name), 'utf8')]);
  const held = files();
  const r = run(before(root));
  run(after(root));
  assert.deepEqual(files(), held, 'the hook writes nothing');
  assert.equal(r.stderr, '');
  assert.match(r.stdout, /a section headed "Not yet in the state file"/);
  assert.ok(r.stdout.includes(now));
  assert.ok(r.stdout.length < 2000);
});

test('every other window, event and place stays silent', () => {
  const { root } = setup();
  const silent = (payload, env) => { const r = run(payload, env); assert.deepEqual([r.stdout, r.stderr], ['', ''], JSON.stringify(payload)); };
  for (const event of [after, before]) {
    silent(event(root), { CLAUDE_PID: '78' });
    silent(event(root), { CLAUDE_PID: undefined });
    silent(event(root, { agent_id: 'agent-1' }));
    silent(event(setup({ board: 'complete' }).root));
    silent(event(setup({ window: 'none' }).root));
    silent(event(OUTSIDE));
  }
  for (const source of ['startup', 'resume', 'clear', 'fork', undefined]) silent(after(root, { source }));
  silent({ hook_event_name: 'PostCompact', cwd: root });
});

test('a fault leaves one stderr line and no context', () => {
  const { root, now } = setup();
  rmSync(now);
  mkdirSync(now);
  const r = run(after(root));
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /^\[afk-master-compact\] SKIPPED: .*\n$/);
  const unread = run('not json');
  assert.deepEqual([unread.stdout, unread.stderr], ['', '[afk-master-compact] SKIPPED: hook input is not JSON\n']);
});

test('after a clear the master\'s window is told the same, only where its key stands', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'compact-hook-')));
  roots.push(root);
  const { now, afkDir } = quietMaster(root);
  const cleared = after(root, { source: 'clear' });
  const { hookSpecificOutput: out } = JSON.parse(run(cleared).stdout);
  assert.equal(out.hookEventName, 'SessionStart');
  assert.match(out.additionalContext, /^\[afk-master\] This window was cleared\. It is recorded as the continuous master of epic e1/);
  assert.ok(out.additionalContext.includes(`- guide: ${join(afkDir, 'master', 'guide.md')}\n- state: ${now}, last written 2026-12-26T09:50:00Z\n`), out.additionalContext);
  assert.match(readFileSync(ROUTE, 'utf8'), /^## After a clear of its own$/m);
  assert.ok(out.additionalContext.includes(`"After a clear of its own" says in ${ROUTE}`));
  assert.equal(run(cleared, { CLAUDE_PID: '78' }).stdout, '');
  for (const config of ['', CONFIG.replace(': on', ': off'), 'master-self-clear: on\n']) {
    writeFileSync(join(afkDir, 'config.md'), config);
    const r = run(cleared);
    assert.deepEqual([r.stdout, r.stderr], ['', ''], config);
  }
  assert.notEqual(run(after(root)).stdout, '', 'a compaction needs no key');
});

test('hooks.json runs the hook before each compaction, after it and after a clear, and nowhere else', () => {
  const { hooks } = JSON.parse(readFileSync(HOOKS_JSON, 'utf8'));
  const uses = Object.entries(hooks).flatMap(([event, groups]) => groups
    .filter((group) => group.hooks.some((hook) => hook.command.includes('afk-master-compact.mjs')))
    .map((group) => [event, group.matcher]));
  assert.deepEqual(uses, [['SessionStart', 'clear'], ['SessionStart', 'compact'], ['PreCompact', undefined]]);
});
