// The window module on a stand-in host, so that CI runs its scenarios without a
// Claude Code install; `claude plugin test` runs the same ones on the engine.
// The script it asks runs here as the host runs it.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'node:test';

import { MASTER_CLEAR_LINE } from '../lib/window-request.mjs';
import { quietMaster } from './fixtures/quiet-master.mjs';
import { SCENARIOS, answerOf } from './fixtures/window-scenarios.mjs';

const PATH = '/data/window-77.json';
const MODULE = new URL('./afk-window.mjs', import.meta.url);
const settle = () => new Promise((resolve) => setImmediate(resolve));

async function standIn({ hookEnv = async () => ({ CLAUDE_PLUGIN_DATA: '/data', CLAUDE_PID: '77' }), left } = {}) {
  // A module of its own for each host: it keeps the wait in its variables.
  const { register } = await import(`${MODULE}?${standIn.count = (standIn.count ?? 0) + 1}`);
  const hooks = {};
  register((event, hook) => { hooks[event] = hook; });
  const files = new Map(left && [[PATH, JSON.stringify(left)]]);
  const env = {};
  const timers = new Set();
  let now = 0;
  let turns = 0;
  const host = { ran: [], said: [], submitted: [], world: {}, env, files, facts: () => JSON.parse(env.AFK_WINDOW_FACTS), asking: () => files.has(PATH), ask: (request) => files.set(PATH, JSON.stringify(request)) };
  const { world } = host;
  const $ = {
    plugin: { root: '/plugin' },
    process: {
      hookEnv,
      run: async (argv, { stdin }) => {
        assert.deepEqual(argv, ['node', '/plugin/hooks/afk-window-check.mjs']);
        await world.onCheck?.();
        if (world.checkFails) return { exitCode: 1, stdout: '', stderr: 'boom' };
        return { exitCode: 0, stdout: JSON.stringify(answerOf(JSON.parse(stdin), files, world)), stderr: '' };
      },
    },
    env: { get: async (name) => env[name], set: async (name, value) => { env[name] = value; return {}; } },
    fs: {
      exists: async (path) => files.has(path),
    },
    prompt: {
      read: async () => ({ text: world.draft ?? '', cursor: 0 }),
      submit: async ({ text }) => { if (world.refuseSubmit) throw new Error(world.refuseSubmit); host.submitted.push(text); return { text }; },
    },
    session: { usage: async () => ({ context: { tokens: world.tokens, window: 1_000_000 } }) },
    clock: { now: async () => now, after: (ms, fn) => { const timer = { at: now + ms, fn }; timers.add(timer); return { cancel: () => timers.delete(timer) }; } },
    ui: { log: (text) => { host.said.push(text); } },
    command: { run: async (call) => { if (world.refuse) throw new Error(world.refuse); host.ran.push(call); return {}; } },
  };
  const raise = (event, e) => (hooks[event] ? hooks[event]($, Object.freeze(e), async (passed) => passed) : e);
  Object.assign(host, {
    prompt: async (prompt) => { await raise('prompt.submit', { text: 'x', wait: false, ...prompt }); },
    command: async (command, origin = { kind: 'sdk' }) => { await raise('command.run', { command, args: '', origin }); },
    end: async (reason) => { await raise('session.end', { reason, sessionId: 's' }); },
    turn: async ({ prompt, during, agentId, reason = 'answer', lasts = 0 } = {}) => {
      const turnId = `t${turns += 1}`;
      if (prompt) await host.prompt(prompt);
      await raise('turn.start', { text: '', turnId, ...(agentId && { agentId }) });
      if (during) await host.prompt({ ...during, turnId });
      await host.advance(lasts);
      await raise('turn.complete', { answer: 'the answer', turnId, reason, ...(agentId && { agentId }) });
    },
    advance: async (seconds) => {
      const end = now + seconds * 1000;
      for (;;) {
        const due = [...timers].filter((timer) => timer.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!due) break;
        now = due.at;
        timers.delete(due);
        due.fn();
        for (let i = 0; i < 20; i += 1) await settle();
      }
      now = end;
    },
  });
  await raise('session.start', { source: 'startup' });
  return host;
}

describe('the window module', () => {
  for (const [name, scenario] of Object.entries(SCENARIOS)) {
    test(name, async () => scenario(await standIn(), assert.deepEqual));
  }
});

test('the module tells its helper where to ask, and drops what an earlier process left', async () => {
  const host = await standIn({ left: { command: 'clear', args: '' } });
  assert.deepEqual(host.env, { AFK_WINDOW_REQUEST: PATH, AFK_WINDOW_FACTS: '{"spokeAt":0}' });
  assert.equal(host.asking(), false);
  await host.turn();
  await host.advance(60);
  assert.deepEqual([host.ran, host.said], [[], []]);
});

test('a build without the call it needs starts as before, with nowhere to ask', async () => {
  const host = await standIn({ hookEnv: null });
  assert.deepEqual(host.env, {});
  await host.turn();
  await host.advance(60);
  assert.deepEqual(host.said, []);
});

test('the plugin names the module beside its command hooks', () => {
  const { modules, hooks } = JSON.parse(readFileSync(new URL('./hooks.json', import.meta.url), 'utf8'));
  assert.deepEqual(modules, ['./afk-window.mjs']);
  assert.ok(hooks.SessionStart && hooks.Stop);
});

test('the module uses only events the oldest supported build knows', () => {
  const source = readFileSync(fileURLToPath(MODULE), 'utf8');
  const events = [...source.matchAll(/\bon\('([^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(events, ['command.run', 'prompt.submit', 'session.end', 'session.start', 'turn.complete', 'turn.start']);
});

test('the check script answers in JSON, and a fault exits 1', () => {
  const script = fileURLToPath(new URL('./afk-window-check.mjs', import.meta.url));
  const run = (input) => spawnSync(process.execPath, [script], { input, encoding: 'utf8' });
  const kept = run(JSON.stringify({ request: { command: 'exit' }, answer: 'x' }));
  assert.equal(kept.status, 0);
  assert.match(JSON.parse(kept.stdout).keep, /unknown request/);
  const fault = run('not json');
  assert.equal(fault.status, 1);
  assert.equal(fault.stdout, '');
  assert.match(fault.stderr, /^\[afk-window\] /);

  const dir = mkdtempSync(join(tmpdir(), 'window-check-'));
  const take = join(dir, 'window-77.json');
  try {
    writeFileSync(take, '{"command":"exit"}');
    assert.deepEqual(JSON.parse(run(JSON.stringify({ take, answer: 'x' })).stdout), { keep: 'unknown request', request: { command: 'exit' } });
    assert.equal(existsSync(take), false);

    const { request } = quietMaster(dir, { writtenAt: new Date() });
    const facts = { tokens: 200_000, arrivedAt: Date.now() - 60_000, spokeAt: Date.now() - 3_600_000 };
    const decided = (seen) => {
      writeFileSync(take, JSON.stringify({ ...request, facts, jobsCompared: true }));
      return JSON.parse(run(JSON.stringify({ take, answer: MASTER_CLEAR_LINE, facts: seen })).stdout);
    };
    assert.equal(decided(facts).command, 'clear');
    assert.match(decided({ ...facts, arrivedAt: Date.now() + 60_000 }).keep, /^a message arrived after the last write/, 'what the module saw since the ask counts');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
