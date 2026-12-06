// gemini-gate tests.
//
// Every case runs against a stub `agy` selected through GEMINI_GATE_BIN: a
// review is a metered call. The stub records its argv and stdin, then prints a
// scripted stream-json transcript shaped like the ones agy 1.5.5 produced in
// the probes recorded in docs/designs/specs/2026-11-11-gemini-agy-gate.md.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';

import { createReviewFixture, gateTestEnv, spawnGate } from './gate-test-env.mjs';

const fixture = createReviewFixture();
after(fixture.cleanup);
const { cwd } = fixture;
const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
writeFileSync(join(cwd, 'safe.txt'), 'Review fixture, revised\n');
git('commit', '-qam', 'small change');
const small = git('rev-parse', 'HEAD');
// Past the 64 KiB pipe buffer, so a stub that never reads stdin raises EPIPE.
writeFileSync(join(cwd, 'large.txt'), `${'gemini review fixture line\n'.repeat(8000)}`);
git('add', 'large.txt');
git('commit', '-qm', 'large change');
const large = git('rev-parse', 'HEAD');

const GATE = fileURLToPath(new URL('../skills/afk-gemini-review/gemini-gate.mjs', import.meta.url));
const capture = join(cwd, '..', `${cwd.split(/[\\/]/).pop()}-agy-capture.json`);
after(() => rmSync(capture, { force: true }));

const stubJs = join(cwd, '..', `${cwd.split(/[\\/]/).pop()}-agy-stub.cjs`);
const stubBin = join(cwd, '..', `${cwd.split(/[\\/]/).pop()}-agy-stub.${process.platform === 'win32' ? 'cmd' : 'sh'}`);
after(() => { rmSync(stubJs, { force: true }); rmSync(stubBin, { force: true }); });
writeFileSync(stubJs, `const fs = require('node:fs');
const args = process.argv.slice(2);
const scenario = process.env.AGY_STUB || 'success';
const model = args[args.indexOf('--model') + 1];
const emit = (event) => process.stdout.write(JSON.stringify(event) + '\\n');
const step = (step_type, extra = {}) => emit({ event: 'step_update', step_update: { conversation_id: 'c1', state: 'DONE', step_type, ...extra } });
const result = (fields) => emit({ event: 'result', result: { conversation_id: 'c1', usage: {}, ...fields } });
const finish = (code = 0) => process.stdout.write('', () => process.exit(code));
const launcher = require('node:path').basename(__filename, '.cjs');
const launcherFile = launcher + (process.platform === 'win32' ? '.cmd' : '.sh');
if (scenario.startsWith('early-')) {
  if (scenario === 'early-notfound') { process.stderr.write("'" + require('node:path').join(__dirname, launcherFile) + "' is not recognized as an internal or external command,\\n"); process.exit(1); }
  if (scenario === 'early-notfound-sh') { process.stderr.write('sh: 1: ' + (process.platform === 'win32' ? launcherFile : require('node:path').join(__dirname, launcherFile)) + ': not found\\n'); process.exit(127); }
  if (scenario === 'early-elsewhere-sh') { process.stderr.write('sh: 1: /opt/bin/' + launcherFile + ': not found\\n'); process.exit(127); }
  if (scenario === 'early-exe') { process.stderr.write("'" + launcher + ".exe' is not recognized as an internal or external command,\\n"); process.exit(1); }
  if (scenario === 'early-dependency') { process.stderr.write("'node' is not recognized as an internal or external command,\\n"); process.exit(1); }
  if (scenario === 'early-vendor') { process.stderr.write("'vendor-" + launcher + "' is not recognized as an internal or external command,\\n"); process.exit(1); }
  if (scenario === 'early-vendor-sh') { process.stderr.write('bash: vendor-' + launcher + ': command not found\\n'); process.exit(127); }
  if (scenario === 'early-settings') { process.stderr.write("Error: ENOENT: no such file or directory, open 'settings.json'\\n"); process.exit(1); }
  if (scenario === 'early-auth') result({ status: 'ERROR', response: '', error: 'authentication failed or timed out', finished_reason: 'error' });
  else result({ status: 'SUCCESS', response: 'Looks fine.\\nAPPROVE' });
  finish(scenario === 'early-auth' ? 1 : 0);
} else {
  const stdin = fs.readFileSync(0, 'utf8');
  fs.writeFileSync(${JSON.stringify(capture)}, JSON.stringify({ args, stdin, cwd: process.cwd() }));
  if (scenario === 'auth') { result({ status: 'ERROR', response: '', error: 'authentication failed or timed out', finished_reason: 'error' }); finish(1); }
  else if (scenario === 'unknown-model') { result({ status: 'ERROR', response: '', error: 'invalid model selection: model ' + model + ' is not recognized as a known model or custom model in settings', finished_reason: 'error' }); finish(1); }
  else if (scenario === 'timeout-quota') { result({ status: 'ERROR', response: '', error: 'quota exceeded', finished_reason: 'print_timeout' }); finish(3); }
  else if (scenario === 'rate-limit') { result({ status: 'ERROR', response: '', error: 'RESOURCE_EXHAUSTED: quota exceeded (429)', finished_reason: 'error' }); finish(1); }
  else if (scenario === 'failed') { result({ status: 'ERROR', response: '', error: 'backend exploded', finished_reason: 'error' }); finish(1); }
  else {
    if (scenario === 'step-first') step('user_input');
    if (scenario === 'mismatch-quota') { emit({ event: 'init', init: { model: 'claude-opus-5-5-high' } }); result({ status: 'ERROR', response: '', error: 'RESOURCE_EXHAUSTED: quota exceeded (429)', finished_reason: 'error' }); finish(1); return; }
    if (scenario === 'session-quota') { emit({ event: 'init', init: { model } }); step('user_input'); result({ status: 'ERROR', response: '', error: 'RESOURCE_EXHAUSTED: quota exceeded (429)', finished_reason: 'error' }); finish(1); return; }
    if (scenario === 'bad-step-quota') { emit({ event: 'init', init: { model } }); emit({ event: 'step_update', step_update: 'checkpoint' }); result({ status: 'ERROR', response: '', error: 'quota exceeded', finished_reason: 'error' }); finish(1); return; }
    if (scenario !== 'no-init') emit({ event: 'init', init: { model: scenario === 'mismatch' ? 'claude-opus-5-5-high' : model, permission_mode: 'request-review', tools: ['read_file'] } });
    if (scenario === 'second-init') emit({ event: 'init', init: { model: 'claude-opus-5-5-high', permission_mode: 'request-review', tools: ['read_file'] } });
    if (scenario === 'blank-init') emit({ event: 'init', init: { permission_mode: 'request-review', tools: ['read_file'] } });
    if (scenario === 'stray-text') process.stdout.write('warning: something odd\\n');
    if (scenario === 'unknown-event') emit({ event: 'telemetry', telemetry: {} });
    if (scenario === 'array-record') process.stdout.write('[{"event":"init"}]\\n');
    step('user_input');
    step('tool', { tool_name: 'read_file', tool_info: { name: 'read_file', parameters: { Path: 'safe.txt' } } });
    if (scenario === 'denied-read') step('tool', { state: 'ERROR', tool_name: 'grep_search' });
    if (scenario === 'subagent') step('subagent', { tool_name: 'invoke_subagent' });
    if (scenario === 'agent-tool') step('tool', { tool_name: 'browser_subagent' });
    if (scenario === 'unknown-step') step('checkpoint');
    if (scenario === 'unnamed-tool') step('tool');
    if (scenario === 'blank-tool') step('tool', { tool_name: '  ' });
    step('agent_response', { text_delta: 'Looks fine.' });
    if (scenario === 'no-result') finish(0);
    else if (scenario === 'timeout') { result({ status: 'SUCCESS', response: 'partial', finished_reason: 'print_timeout' }); finish(3); }
    else if (scenario === 'nonzero-success') { result({ status: 'SUCCESS', response: 'Looks fine.\\nAPPROVE' }); finish(1); }
    else if (scenario === 'no-verdict') { result({ status: 'SUCCESS', response: 'I looked at it.' }); finish(0); }
    else if (scenario === 'empty') { result({ status: 'SUCCESS', response: '' }); finish(0); }
    else if (scenario === 'design') { result({ status: 'SUCCESS', response: 'Reasoning holds.\\nSOUND' }); finish(0); }
    else if (scenario === 'trailing-step') { result({ status: 'SUCCESS', response: 'Looks fine.\\nAPPROVE' }); step('agent_response', { text_delta: 'More.' }); finish(0); }
    else if (scenario === 'two-results') { result({ status: 'SUCCESS', response: 'Looks fine.\\nAPPROVE' }); result({ status: 'SUCCESS', response: 'Looks fine.\\nAPPROVE' }); finish(0); }
    else if (scenario === 'statusless-quota') { result({ response: '', error: 'quota exceeded' }); finish(1); }
    else if (scenario === 'array-response') { result({ status: 'SUCCESS', response: ['APPROVE'] }); finish(0); }
    else if (scenario === 'result-string') { emit({ event: 'result', result: 'SUCCESS' }); finish(0); }
    else if (scenario === 'null-finished') { result({ status: 'SUCCESS', response: 'Looks fine.\\nAPPROVE', finished_reason: null }); finish(0); }
    else if (scenario === 'empty-finished') { result({ status: 'SUCCESS', response: 'Looks fine.\\nAPPROVE', finished_reason: '' }); finish(0); }
    else { result({ status: 'SUCCESS', response: 'Looks fine.\\n\\nVerdict: APPROVE' }); finish(0); }
  }
}
`);
writeFileSync(stubBin, process.platform === 'win32'
  ? `@echo off\r\n"${process.execPath}" "${stubJs}" %*\r\n`
  : `#!/bin/sh\nexec "${process.execPath}" "${stubJs}" "$@"\n`);
chmodSync(stubBin, 0o755);

function run({ args = ['--commit', small], scenario = 'success', env = {} } = {}) {
  rmSync(capture, { force: true });
  return spawnGate([GATE, ...args, '--implementer', 'claude'], {
    cwd,
    encoding: 'utf8',
    env: gateTestEnv({ GEMINI_GATE_BIN: stubBin, AGY_STUB: scenario, ...env }),
  });
}
const sent = () => JSON.parse(readFileSync(capture, 'utf8'));
const assertError = (result, pattern) => {
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /^ERROR: /m);
  if (pattern) assert.match(result.stdout, pattern);
  assert.doesNotMatch(result.stdout, /^(?:Verdict: )?APPROVE$/m);
};
const assertSkip = (result, pattern) => {
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /^SKIPPED: /m);
  if (pattern) assert.match(result.stdout, pattern);
};

test('a complete stream-json turn yields the verdict between markers', () => {
  const result = run();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /^===== GEMINI REVIEW \(final message\) =====\nLooks fine\.\n\nVerdict: APPROVE\n===== END GEMINI REVIEW =====\n$/);
});

test('argv is exactly the stream-json, plan-mode, sandboxed invocation with no prompt bytes', () => {
  const result = run();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const { args, stdin } = sent();
  assert.deepEqual(args, [
    '--input-format', 'stream-json', '--output-format', 'stream-json',
    '--model', 'gemini-4-argon-high', '--mode', 'plan', '--sandbox', '--print-timeout', '900s',
  ]);
  assert.ok(!args.includes('--disable-slash-commands'), 'that flag switches plan mode off');
  assert.ok(args.every((arg) => arg !== ''), 'no empty-valued argument');
  const lines = stdin.split('\n').filter(Boolean);
  assert.equal(lines.length, 1, 'one user turn');
  const message = JSON.parse(lines[0]);
  assert.equal(message.event, 'user');
  assert.match(message.message.content, /Review the single commit/);
  assert.match(message.message.content, /Review fixture, revised/);
  assert.match(message.message.content, /do not start subagents or swarms, and do not create plans or artifacts/);
  assert.ok(args.join(' ').length < 200, 'the prompt never travels on argv');
});

test('--print-args reports the resolved invocation without spawning agy', () => {
  const result = run({ args: ['--commit', small, '--print-args'] });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.model, 'gemini-4-argon-high');
  assert.equal(parsed.promptOnStdin, true);
  assert.deepEqual(parsed.args.slice(-5), ['--mode', 'plan', '--sandbox', '--print-timeout', '900s']);
  assert.equal(existsSync(capture), false);
});

test('the print timeout rounds up with a one-second floor', () => {
  for (const [ms, expected] of [['1', '1s'], ['1500', '2s'], ['120000', '120s']]) {
    const result = run({ args: ['--commit', small, '--print-args'], env: { GEMINI_REVIEW_TIMEOUT_MS: ms } });
    assert.equal(JSON.parse(result.stdout).args.at(-1), expected, ms);
  }
});

test('only a versioned gemini-* model is accepted, before any spawn', () => {
  for (const bad of ['claude-opus-5-5-high', 'gpt-oss-120b-medium', 'gemini-argon', 'gemini-4 argon', 'models/gemini-4-argon-high']) {
    const result = run({ env: { GEMINI_REVIEW_MODEL: bad } });
    assertError(result, /not a versioned Gemini model ID/);
    assert.equal(existsSync(capture), false, `${bad} must not spawn agy`);
  }
  const medium = run({ env: { GEMINI_REVIEW_MODEL: 'gemini-4-argon-medium' } });
  assert.equal(medium.status, 0, medium.stdout + medium.stderr);
  assert.equal(sent().args[sent().args.indexOf('--model') + 1], 'gemini-4-argon-medium');
});

test('identity is verified from every init event', () => {
  assertError(run({ scenario: 'mismatch' }), /requested "gemini-4-argon-high" but an init event reports "claude-opus-5-5-high"/);
  assertError(run({ scenario: 'second-init' }), /requested "gemini-4-argon-high" but an init event reports "claude-opus-5-5-high"/);
  assertError(run({ scenario: 'blank-init' }), /an init event names no model/);
  assertError(run({ scenario: 'no-init' }), /no init event naming the session model/);
  assertError(run({ scenario: 'step-first' }), /the stream does not open with the session's init event/);
});

test('the stream must end with its one result, and that result must be well formed', () => {
  assertError(run({ scenario: 'trailing-step' }), /does not end with its one result event \(1 result event\(s\), 1 record\(s\) after the first\)/);
  assertError(run({ scenario: 'two-results' }), /does not end with its one result event \(2 result event\(s\)/);
  assertError(run({ scenario: 'result-string' }), /carries no result object/);
  assertError(run({ scenario: 'array-response' }), /carries no text response/);
  assertError(run({ scenario: 'null-finished' }), /ended the turn early \(finished_reason null\)/);
  assertError(run({ scenario: 'empty-finished' }), /ended the turn early \(finished_reason ""\)/);
  // Unavailability is read only from an explicit ERROR status, never inferred.
  assertError(run({ scenario: 'statusless-quota' }), /Gemini review failed \(status null\)/);
});

test('a record the gate does not recognise discards the review', () => {
  assertError(run({ scenario: 'stray-text' }), /1 record\(s\) this gate does not recognise \(first: "warning: something odd"\)/);
  assertError(run({ scenario: 'unknown-event' }), /does not recognise \(first: "\{\\"event\\":\\"telemetry\\"/);
  assertError(run({ scenario: 'array-record' }), /does not recognise/);
});

test('delegation is refused; denied read tools are not', () => {
  assertError(run({ scenario: 'subagent' }), /delegated work \(step "subagent"/);
  assertError(run({ scenario: 'agent-tool' }), /delegated work \(step "tool", tool "browser_subagent"\)/);
  assertError(run({ scenario: 'unknown-step' }), /delegated work \(step "checkpoint"/);
  assertError(run({ scenario: 'unnamed-tool' }), /a tool step that names no tool/);
  assertError(run({ scenario: 'blank-tool' }), /a tool step that names no tool/);
  const denied = run({ scenario: 'denied-read' });
  assert.equal(denied.status, 0, denied.stdout + denied.stderr);
  assert.match(denied.stdout, /APPROVE/);
});

test('unavailability reported by agy skips, even with a nonzero exit', () => {
  assertSkip(run({ scenario: 'auth' }), /agy is not signed in/);
  assertSkip(run({ scenario: 'unknown-model' }), /not offered to this agy account — run `agy models`/);
  assertSkip(run({ scenario: 'rate-limit' }), /rate-limited or out of quota/);
});

test('only a startup failure can skip; a session that ran and failed is an error', () => {
  assertError(run({ scenario: 'mismatch-quota' }), /an init event reports "claude-opus-5-5-high" instead/);
  assertError(run({ scenario: 'bad-step-quota' }), /delegated work \(step null/);
  assertError(run({ scenario: 'session-quota' }), /Gemini review failed \(status "ERROR"\): RESOURCE_EXHAUSTED/);
  assertError(run({ scenario: 'timeout-quota' }), /timed out after 900s/);
});

test('incomplete or failed turns are errors, never verdicts', () => {
  assertError(run({ scenario: 'failed' }), /Gemini review failed \(status "ERROR"\): backend exploded/);
  assertError(run({ scenario: 'timeout' }), /timed out after 900s/);
  assertError(run({ scenario: 'no-result' }), /without a result event/);
  assertError(run({ scenario: 'nonzero-success' }), /exited 1 after a successful result/);
  assertError(run({ scenario: 'no-verdict' }), /without the mandated verdict line/);
  assertError(run({ scenario: 'empty' }), /empty review/);
});

test('an early exit on a large prompt is classified from agy\'s own result', () => {
  assertSkip(run({ args: ['--commit', large], scenario: 'early-auth' }), /agy is not signed in/);
  // A stub that never read stdin cannot have reviewed it, whatever it prints.
  // Where the platform reports no EPIPE, the unread prompt still never yields a
  // verdict: the stub prints no init event, so identity fails closed.
  assertError(run({ args: ['--commit', large], scenario: 'early-success' }), /exited before reading the review prompt|no init event/);
});

test('a design target uses the design vocabulary', () => {
  writeFileSync(join(cwd, 'design.md'), '# Design\nThe gate refuses delegation.\n');
  try {
    const result = run({ args: ['--design', 'design.md'], scenario: 'design' });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /SOUND/);
    assert.match(JSON.parse(sent().stdin.trim()).message.content, /The gate refuses delegation\./);
  } finally {
    rmSync(join(cwd, 'design.md'), { force: true });
  }
});

test('availability and independence skips', () => {
  assertSkip(run({ env: { GEMINI_REVIEW_GATE: 'off' } }), /disabled via GEMINI_REVIEW_GATE/);
  assertSkip(run({ env: { GEMINI_GATE_BIN: join(cwd, 'no-such-agy') } }), /Antigravity CLI \(agy\) not found/);
  const own = spawnGate([GATE, '--commit', small, '--implementer', 'gemini'], {
    cwd, encoding: 'utf8', env: gateTestEnv({ GEMINI_GATE_BIN: stubBin }),
  });
  assertSkip(own, /independence check/);
});

test('an oversized diff is an error, never truncated', () => {
  assertError(run({ args: ['--commit', large], env: { GEMINI_REVIEW_MAX_CTX_BYTES: '1000' } }), /over the 1000-byte budget/);
});

test('new files travel in the prompt; a binary or oversized one is an error', () => {
  const fresh = join(cwd, 'fresh.txt');
  const blob = join(cwd, 'blob.bin');
  try {
    writeFileSync(fresh, 'brand new content with ``` a fence\n');
    const result = run({ args: ['--uncommitted'] });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const content = JSON.parse(sent().stdin.trim()).message.content;
    assert.match(content, /## New files\n### "fresh\.txt"\n````\nbrand new content with ``` a fence\n````/);
    assert.match(content, /The full content of each new file is included below under "New files"; it is authoritative\./);
    rmSync(capture, { force: true });
    assertError(run({ args: ['--uncommitted'], env: { GEMINI_REVIEW_MAX_CTX_BYTES: '20' } }), /new file "fresh\.txt" is \d+ bytes, over the 20-byte budget/);
    writeFileSync(blob, Buffer.from([0x00, 0x01, 0x02]));
    assertError(run({ args: ['--uncommitted'] }), /new file "blob\.bin" is binary/);
    assert.equal(existsSync(capture), false, 'an unshowable new file never reaches agy');
  } finally {
    rmSync(fresh, { force: true });
    rmSync(blob, { force: true });
  }
});

test('every target is reviewed from the worktree root', () => {
  const sub = join(cwd, 'sub');
  mkdirSync(sub, { recursive: true });
  writeFileSync(join(cwd, 'design.md'), '# Design\nThe gate refuses delegation.\n');
  const fromSub = (args, scenario) => {
    rmSync(capture, { force: true });
    return spawnGate([GATE, ...args, '--implementer', 'claude'], {
      cwd: sub, encoding: 'utf8', env: gateTestEnv({ GEMINI_GATE_BIN: stubBin, AGY_STUB: scenario }),
    });
  };
  try {
    for (const [args, scenario] of [[['--commit', small], 'success'], [['--design', join('..', 'design.md')], 'design']]) {
      const result = fromSub(args, scenario);
      assert.equal(result.status, 0, result.stdout + result.stderr);
      assert.equal(realpathSync(sent().cwd), realpathSync(cwd), args[0]);
    }
  } finally {
    rmSync(sub, { recursive: true, force: true });
    rmSync(join(cwd, 'design.md'), { force: true });
  }
});

test('a binary change is an error, never approved unseen', () => {
  const before = git('rev-parse', 'HEAD');
  try {
    writeFileSync(join(cwd, 'tracked.bin'), Buffer.from([0x00, 0x01, 0x02]));
    git('add', 'tracked.bin');
    git('commit', '-qm', 'binary change');
    assertError(run({ args: ['--commit', git('rev-parse', 'HEAD')] }), /the change includes a binary file/);
    writeFileSync(join(cwd, 'tracked.bin'), Buffer.from([0x00, 0x03, 0x04]));
    assertError(run({ args: ['--uncommitted'] }), /the change includes a binary file/);
    assert.equal(existsSync(capture), false, 'a binary change never reaches agy');
  } finally {
    git('reset', '-q', '--hard', before);
  }
});

test('a new file\'s fence outgrows every backtick run in it', () => {
  const fresh = join(cwd, 'ticks.md');
  try {
    // More runs than a spread call can take as arguments.
    writeFileSync(fresh, `${'`'.repeat(7)}\n${'a`'.repeat(300000)}\n`);
    const result = run({ args: ['--uncommitted'], env: { GEMINI_REVIEW_MAX_CTX_BYTES: '2000000' } });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(JSON.parse(sent().stdin.trim()).message.content, /### "ticks\.md"\n`{8}\n`{7}\n/);
  } finally {
    rmSync(fresh, { force: true });
  }
});

test('only a shell\'s own no-such-command for the launcher means agy is absent', () => {
  assertSkip(run({ scenario: 'early-notfound' }), /Antigravity CLI \(agy\) not found/);
  assertSkip(run({ scenario: 'early-notfound-sh' }), /Antigravity CLI \(agy\) not found/);
  for (const scenario of ['early-dependency', 'early-exe', 'early-vendor', 'early-vendor-sh', 'early-elsewhere-sh', 'early-settings']) {
    assertError(run({ scenario }), /without a result event|exited before reading the review prompt/);
  }
});

test('content that is not valid UTF-8 is an error, never shown altered', () => {
  const latin1 = Buffer.from('café\n', 'latin1');
  const before = git('rev-parse', 'HEAD');
  try {
    writeFileSync(join(cwd, 'fresh-utf8.txt'), '﻿café 中文\n');
    const ok = run({ args: ['--uncommitted'] });
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(JSON.parse(sent().stdin.trim()).message.content, /\n﻿café 中文\n/);
    rmSync(join(cwd, 'fresh-utf8.txt'));
    writeFileSync(join(cwd, 'fresh-latin1.txt'), latin1);
    assertError(run({ args: ['--uncommitted'] }), /new file "fresh-latin1\.txt" is not valid UTF-8/);
    rmSync(join(cwd, 'fresh-latin1.txt'));
    writeFileSync(join(cwd, 'safe.txt'), latin1);
    assertError(run({ args: ['--uncommitted'] }), /git output is not valid UTF-8/);
    git('commit', '-qam', 'latin-1 change');
    assertError(run({ args: ['--commit', git('rev-parse', 'HEAD')] }), /git output is not valid UTF-8/);
    writeFileSync(join(cwd, 'design-latin1.md'), latin1);
    assertError(run({ args: ['--design', 'design-latin1.md'], scenario: 'design' }), /--design "design-latin1\.md" is not valid UTF-8/);
    assert.equal(existsSync(capture), false, 'altered content never reaches agy');
  } finally {
    rmSync(join(cwd, 'fresh-utf8.txt'), { force: true });
    rmSync(join(cwd, 'fresh-latin1.txt'), { force: true });
    rmSync(join(cwd, 'design-latin1.md'), { force: true });
    git('reset', '-q', '--hard', before);
  }
});
