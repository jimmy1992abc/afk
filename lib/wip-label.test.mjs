import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { labelIssues } from './wip-label.mjs';

const helper = fileURLToPath(new URL('./wip-label.mjs', import.meta.url));
const remote = 'https://github.com/org/repo.git';
const posix = { skip: process.platform === 'win32' ? 'the fake gh is a POSIX script' : false };

// Only the tracker boundary is faked: the helper spawns whatever `gh` PATH resolves.
const fakeGh = String.raw`const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(process.env.GH_LOG, JSON.stringify(args) + '\n');
if ('GH_HOST' in process.env || 'GH_REPO' in process.env) fs.appendFileSync(process.env.GH_LOG, JSON.stringify(['ENV', process.env.GH_HOST ?? null, process.env.GH_REPO ?? null]) + '\n');
const id = args[2];
if (process.env.GH_IGNORE_TERM) process.on('SIGTERM', () => {});
if (process.env.GH_SLEEP_ID === id) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000); }
if (process.env.GH_FAIL_ID === id) { process.stderr.write("could not add label: 'status:wip' not found\nsecond line\n"); process.exit(1); }
`;

function workspace({ config, gh = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'afk-wip-label-'));
  const afkDir = join(root, '.afk');
  mkdirSync(afkDir);
  if (config !== undefined) writeFileSync(join(afkDir, 'config.md'), config);
  const bin = join(root, 'bin');
  mkdirSync(bin);
  if (gh) {
    // PATH holds only this directory, so no real `gh` installed beside node can answer.
    writeFileSync(join(root, 'gh.cjs'), fakeGh);
    writeFileSync(join(bin, 'gh'), `#!/bin/sh\nexec '${process.execPath}' '${join(root, 'gh.cjs')}' "$@"\n`);
    chmodSync(join(bin, 'gh'), 0o755);
  }
  const log = join(root, 'gh.log');
  const env = { ...process.env, PATH: bin, GH_LOG: log };
  delete env.GH_HOST;
  delete env.GH_REPO;
  const calls = () => {
    try { return readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line)); }
    catch { return []; }
  };
  return { root, afkDir, env, calls, done: () => rmSync(root, { recursive: true, force: true }) };
}

const forge = (lines) => `# afk config\n\n## forge\n${lines}\n\n## merge\npolicy: leave-open\n`;

test('no config, a blank key, or a key outside ## forge runs nothing and says why', posix, () => {
  for (const config of [undefined, forge('wip-label:'), forge('# wip-label: status:wip'),
    '## merge\nwip-label: status:wip\n']) {
    const w = workspace({ config });
    try {
      const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42'], env: w.env });
      assert.deepEqual(lines, ['wip-label: SKIPPED: no wip-label configured']);
      assert.deepEqual(w.calls(), []);
    } finally { w.done(); }
  }
});

test('an unreadable config skips rather than guessing a label', posix, () => {
  const w = workspace({ config: Buffer.from([0x23, 0x0a, 0xff, 0xfe]) });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42'], env: w.env });
    assert.deepEqual(lines, ['wip-label: SKIPPED: configuration is unreadable']);
    assert.deepEqual(w.calls(), []);
  } finally { w.done(); }
});

test('the label goes on each Issue through gh, bound to the remote\'s repository', posix, () => {
  const w = workspace({ config: forge('wip-label: status:wip   # added by the run') });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42', '43'], env: w.env });
    assert.deepEqual(lines, ['wip-label: #42 labelled status:wip', 'wip-label: #43 labelled status:wip']);
    assert.deepEqual(w.calls(), [
      ['issue', 'edit', '42', '--repo', 'github.com/org/repo', '--add-label=status:wip'],
      ['issue', 'edit', '43', '--repo', 'github.com/org/repo', '--add-label=status:wip'],
    ]);
  } finally { w.done(); }
});

test('an ambient GH_HOST or GH_REPO cannot move the write to another repository', posix, () => {
  const w = workspace({ config: forge('wip-label: status:wip') });
  try {
    labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42'],
      env: { ...w.env, GH_HOST: 'enterprise.example', GH_REPO: 'elsewhere/repo' } });
    assert.deepEqual(w.calls(), [['issue', 'edit', '42', '--repo', 'github.com/org/repo', '--add-label=status:wip']]);
  } finally { w.done(); }
});

test('a configured host-less repository under another GH_HOST is ambiguous, so nothing runs', posix, () => {
  const w = workspace({ config: forge('wip-label: wip\ngithub-repository: other/place') });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['7'],
      env: { ...w.env, GH_HOST: 'enterprise.example' } });
    assert.deepEqual(lines, ['wip-label: SKIPPED: host ambiguous — GH_HOST names enterprise.example; qualify `github-repository` as HOST/OWNER/REPO']);
    assert.deepEqual(w.calls(), []);
    labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['7'], env: { ...w.env, GH_HOST: 'GitHub.com' } });
    assert.deepEqual(w.calls()[0], ['issue', 'edit', '7', '--repo', 'github.com/other/place', '--add-label=wip']);
  } finally { w.done(); }
  const qualified = workspace({ config: forge('wip-label: wip\ngithub-repository: enterprise.example/o/r') });
  try {
    labelIssues({ afkDir: qualified.afkDir, remoteUrl: remote, ids: ['9'], env: { ...qualified.env, GH_HOST: 'enterprise.example' } });
    assert.deepEqual(qualified.calls(), [['issue', 'edit', '9', '--repo', 'enterprise.example/o/r', '--add-label=wip']]);
  } finally { qualified.done(); }
});

test('a configured github-repository outranks the remote', posix, () => {
  const w = workspace({ config: forge('wip-label: wip\ngithub-repository: other/place') });
  try {
    labelIssues({ afkDir: w.afkDir, remoteUrl: 'https://example.test/x/y.git', ids: ['7'], env: w.env });
    assert.deepEqual(w.calls(), [['issue', 'edit', '7', '--repo', 'github.com/other/place', '--add-label=wip']]);
  } finally { w.done(); }
});

test('a label beginning with a dash stays one argument', posix, () => {
  const w = workspace({ config: forge('wip-label: --repo=evil/x') });
  try {
    labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42'], env: w.env });
    assert.deepEqual(w.calls(), [['issue', 'edit', '42', '--repo', 'github.com/org/repo', '--add-label=--repo=evil/x']]);
  } finally { w.done(); }
});

test('one failure is reported and the other Issues are still labelled', posix, () => {
  const w = workspace({ config: forge('wip-label: status:wip') });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42', '43', '44'],
      env: { ...w.env, GH_FAIL_ID: '43' } });
    assert.deepEqual(lines, [
      'wip-label: #42 labelled status:wip',
      "wip-label: #43 FAILED: exit 1: could not add label: 'status:wip' not found",
      'wip-label: #44 labelled status:wip',
    ]);
    assert.equal(w.calls().length, 3);
  } finally { w.done(); }
});

test('a command that hangs is stopped and reported', posix, () => {
  const w = workspace({ config: forge('wip-label: status:wip') });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42', '43'],
      env: { ...w.env, GH_SLEEP_ID: '42' }, timeoutMs: 300 });
    assert.deepEqual(lines, ['wip-label: #42 FAILED: timed out after 300 ms', 'wip-label: #43 labelled status:wip']);
  } finally { w.done(); }
});

test('a command that ignores SIGTERM is still stopped at its timeout', posix, () => {
  const w = workspace({ config: forge('wip-label: status:wip') });
  try {
    const started = Date.now();
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42'],
      env: { ...w.env, GH_SLEEP_ID: '42', GH_IGNORE_TERM: '1' }, timeoutMs: 300 });
    assert.deepEqual(lines, ['wip-label: #42 FAILED: timed out after 300 ms']);
    assert.ok(Date.now() - started < 3000, 'the timeout does not wait for the child to choose to exit');
  } finally { w.done(); }
});

test('a missing gh is a failure line, not a crash', posix, () => {
  const w = workspace({ config: forge('wip-label: status:wip'), gh: false });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42'], env: w.env });
    assert.deepEqual(lines, ['wip-label: #42 FAILED: gh could not be started (ENOENT)']);
  } finally { w.done(); }
});

test('a forge without a label adapter, or no nameable repository, runs nothing', posix, () => {
  const cases = [
    [forge('wip-label: wip\nforge: azure-devops'), remote, 'wip-label: SKIPPED: no label adapter for forge: azure-devops'],
    [forge('wip-label: wip\nforge: gitea'), remote, 'wip-label: SKIPPED: no label adapter for forge: gitea'],
    [forge('wip-label: wip\nforge: github'), 'https://dev.azure.com/o/p/_git/r',
      'wip-label: SKIPPED: no GitHub repository — set `github-repository` under `## forge`'],
  ];
  for (const [config, remoteUrl, expected] of cases) {
    const w = workspace({ config });
    try {
      const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl, ids: ['42'], env: w.env });
      assert.deepEqual(lines, [expected]);
      assert.deepEqual(w.calls(), []);
    } finally { w.done(); }
  }
});

test('an id that is not a positive integer is skipped alone', posix, () => {
  const w = workspace({ config: forge('wip-label: wip') });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['-1', '0', 'org/x#3', '9'], env: w.env });
    assert.deepEqual(lines, [
      'wip-label: SKIPPED: not a positive issue reference: -1',
      'wip-label: SKIPPED: not a positive issue reference: 0',
      'wip-label: SKIPPED: not a positive issue reference: org/x#3',
      'wip-label: #9 labelled wip',
    ]);
    assert.deepEqual(w.calls(), [['issue', 'edit', '9', '--repo', 'github.com/org/repo', '--add-label=wip']]);
  } finally { w.done(); }
});

test('a label with a comma would be read as two, so nothing runs', posix, () => {
  const w = workspace({ config: forge('wip-label: status:wip,blocked') });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42'], env: w.env });
    assert.deepEqual(lines, ['wip-label: SKIPPED: a label holding a comma is read by gh as two labels: status:wip,blocked']);
    assert.deepEqual(w.calls(), []);
  } finally { w.done(); }
});

test('a value the launcher refuses is a failure line, and the other Issues are still tried', posix, () => {
  const w = workspace({ config: forge('wip-label: a\u0000b') });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: remote, ids: ['42', '43'], env: w.env });
    assert.equal(lines.length, 2);
    for (const [index, id] of ['42', '43'].entries()) assert.match(lines[index], new RegExp(`^wip-label: #${id} FAILED: gh could not be started \\(ERR_INVALID_ARG_VALUE\\)$`));
    assert.deepEqual(w.calls(), []);
  } finally { w.done(); }
});

test('the CLI runs when reached through a symlinked plugin root', posix, () => {
  const root = mkdtempSync(join(tmpdir(), 'afk-wip-link-'));
  try {
    const linked = join(root, 'plugin');
    symlinkSync(fileURLToPath(new URL('..', import.meta.url)), linked);
    const misuse = spawnSync(process.execPath, [join(linked, 'lib', 'wip-label.mjs')], { encoding: 'utf8' });
    assert.equal(misuse.status, 2);
    assert.match(misuse.stderr, /^wip-label: usage: /);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('importing the helper where argv[1] names no file runs nothing and throws nothing', () => {
  const imported = spawnSync(process.execPath, ['--input-type=module', '-'], {
    encoding: 'utf8',
    input: `await import(${JSON.stringify(new URL('./wip-label.mjs', import.meta.url).href)}); process.stdout.write('imported');`,
  });
  assert.equal(imported.stderr, '');
  assert.equal(imported.status, 0);
  assert.equal(imported.stdout, 'imported');
});

test('a local-path remote names no repository, so nothing runs', posix, () => {
  const w = workspace({ config: forge('wip-label: wip') });
  try {
    const { lines } = labelIssues({ afkDir: w.afkDir, remoteUrl: 'github.com/org/repo.git', ids: ['42'], env: w.env });
    assert.deepEqual(lines, ['wip-label: SKIPPED: no GitHub repository — set `github-repository` under `## forge`']);
    assert.deepEqual(w.calls(), []);
  } finally { w.done(); }
});

test('the CLI prints each outcome, exits 0 on a failure and 2 on misuse', posix, () => {
  const w = workspace({ config: forge('wip-label: status:wip') });
  try {
    const run = (args, env = w.env) => spawnSync(process.execPath, [helper, ...args], { encoding: 'utf8', env });
    const ok = run(['--afk-dir', w.afkDir, '--remote', remote, '42', '43'], { ...w.env, GH_FAIL_ID: '43' });
    assert.equal(ok.status, 0);
    assert.equal(ok.stdout, "wip-label: #42 labelled status:wip\nwip-label: #43 FAILED: exit 1: could not add label: 'status:wip' not found\n");
    for (const args of [['--remote', remote, '42'], ['--afk-dir', w.afkDir, '42'], ['--afk-dir', w.afkDir, '--remote', remote]]) {
      const misuse = run(args);
      assert.equal(misuse.status, 2);
      assert.match(misuse.stderr, /^wip-label: usage: /);
    }
    assert.equal(w.calls().length, 2);
  } finally { w.done(); }
});
