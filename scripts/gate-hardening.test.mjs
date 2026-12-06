// Regression tests for the shared gate modules, against real git and real child
// processes. Every reviewer is a stub: a review is a metered call.

import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, truncateSync, utimesSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { absolutePathEnv, resolveCliBin, shellReportsMissing } from '../lib/gate/spawn.mjs';
import { collectDiff } from '../lib/gate/target.mjs';
import {
  createReviewFixture, gateTestEnv, removeStubDir, spawnGate, TEST_TEMP,
} from './gate-test-env.mjs';

const isWin = process.platform === 'win32';
const posixOnly = { skip: isWin ? 'POSIX executable lookup' : false };
const gate = (skill, file) => fileURLToPath(new URL(`../skills/${skill}/${file}`, import.meta.url));
const CLAUDE = gate('afk-claude-review', 'claude-gate.mjs');
const GEMINI = gate('afk-gemini-review', 'gemini-gate.mjs');
const CODEX = gate('afk-codex-review', 'codex-gate.mjs');
const KIMI = gate('afk-kimi-review', 'kimi-gate.mjs');
const GATES = [
  { name: 'claude', path: CLAUDE, binEnv: 'CLAUDE_GATE_BIN', command: 'claude', implementer: 'codex' },
  { name: 'gemini', path: GEMINI, binEnv: 'GEMINI_GATE_BIN', command: 'agy', implementer: 'claude' },
  { name: 'codex', path: CODEX, binEnv: 'CODEX_GATE_BIN', command: 'codex', implementer: 'claude' },
  { name: 'kimi', path: KIMI, binEnv: 'KIMI_GATE_BIN', command: 'kimi', implementer: 'claude' },
];

function repo(t) {
  const fixture = createReviewFixture();
  const scratch = mkdtempSync(join(tmpdir(), 'afk-hardening-'));
  t.after(() => {
    fixture.cleanup();
    rmSync(scratch, { recursive: true, force: true });
  });
  const git = (...args) => execFileSync('git', args, { cwd: fixture.cwd, encoding: 'utf8' }).trim();
  return { ...fixture, scratch, git };
}

function run(fx, entry, { args = ['--commit', 'HEAD'], env = {}, cwd = fx.cwd } = {}) {
  return spawnGate([entry.path, ...args, '--implementer', entry.implementer], {
    cwd, encoding: 'utf8', env: gateTestEnv(env),
  });
}

function script(path, body) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
  chmodSync(path, 0o755);
  return path;
}

// A reviewer stub that answers on stderr and exits, in the host's launcher form.
function failingStub(dir, name, message) {
  const js = join(dir, `${name}.cjs`);
  writeFileSync(js, `require('node:fs').readFileSync(0);\nprocess.stderr.write(${JSON.stringify(message)}, () => process.exit(1));\n`);
  return script(join(dir, `${name}${isWin ? '.cmd' : '.sh'}`), isWin
    ? `@echo off\r\n"${process.execPath}" "${js}"\r\n`
    : `#!/bin/sh\nexec "${process.execPath}" "${js}"\n`);
}

const errored = (result, pattern) => {
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /^ERROR: /m);
  if (pattern) assert.match(result.stdout, pattern);
};

// ── executable lookup ───────────────────────────────────────────────────────

// The real PATH, minus anything holding the reviewer, so only the checkout could supply it.
const hostPath = (name) => process.env.PATH.split(delimiter)
  .filter((dir) => dir.startsWith('/') && !existsSync(join(dir, name)));

for (const entry of GATES) {
  test(`${entry.name}: empty and relative PATH entries never supply the reviewer`, posixOnly, (t) => {
    const fx = repo(t);
    const marker = join(fx.scratch, 'ran');
    for (const dir of [fx.cwd, join(fx.cwd, 'tools')]) {
      script(join(dir, entry.command), `#!/bin/sh\necho ran >> '${marker}'\necho Logged in\n`);
    }
    const env = { PATH: ['', '.', 'tools', ...hostPath(entry.command)].join(':') };
    const result = run(fx, entry, { env });

    assert.equal(existsSync(marker), false, `checkout ${entry.command} ran: ${result.stderr}`);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /^SKIPPED: /m);
  });
}

test('the reviewer\'s own PATH carries no entry that resolves into the checkout', posixOnly, (t) => {
  const fx = repo(t);
  const seen = join(fx.scratch, 'path');
  const stub = script(join(fx.scratch, 'stub.sh'), `#!/bin/sh\nprintf %s "$PATH" > '${seen}'\nexit 1\n`);
  for (const entry of GATES.slice(0, 2)) {
    rmSync(seen, { force: true });
    run(fx, entry, { env: { [entry.binEnv]: stub, PATH: ['', '.', 'tools', ...hostPath(entry.command)].join(':') } });
    const dirs = readFileSync(seen, 'utf8').split(':');
    assert.deepEqual(dirs.filter((dir) => !dir.startsWith('/') || dir.startsWith(fx.cwd)), [], entry.name);
  }
});

test('a bare name resolves from an absolute PATH entry and an explicit relative path still runs', posixOnly, (t) => {
  const fx = repo(t);
  const trusted = script(join(fx.scratch, 'bin', 'claude'), '#!/bin/sh\nexit 0\n');
  const args = ['--commit', 'HEAD', '--print-args'];
  const bare = run(fx, GATES[0], { args, env: { PATH: [dirname(trusted), ...hostPath('claude')].join(':') } });
  assert.equal(JSON.parse(bare.stdout).bin, trusted);

  const marker = join(fx.scratch, 'ran');
  script(join(fx.cwd, 'tools', 'mine'), `#!/bin/sh\necho ran > '${marker}'\nexit 1\n`);
  run(fx, GATES[0], { env: { CLAUDE_GATE_BIN: './tools/mine' } });
  assert.equal(existsSync(marker), true);
});

test('the reviewer gets an explicit absolute PATH when none survives', () => {
  for (const env of [{}, { PATH: '' }, { PATH: '.:tools' }]) {
    assert.equal(absolutePathEnv(env, { isWin: false }).PATH, '/usr/bin:/bin', JSON.stringify(env));
  }
});

test('lookup keeps a PATH entry as written, so a symlink before .. resolves as the OS would', posixOnly, (t) => {
  const fx = repo(t);
  const configured = script(join(fx.scratch, 'real', 'bin', 'claude'), '#!/bin/sh\n');
  script(join(fx.scratch, 'bin', 'claude'), '#!/bin/sh\n');
  mkdirSync(join(fx.scratch, 'real', 'child'));
  symlinkSync(join(fx.scratch, 'real', 'child'), join(fx.scratch, 'link'));
  const entry = `${fx.scratch}/link/../bin`;
  const found = resolveCliBin('claude', { env: { PATH: entry } });
  assert.equal(found, `${entry}/claude`);
  assert.equal(realpathSync.native(found), realpathSync.native(configured));
});

// ── missing interpreter ─────────────────────────────────────────────────────

for (const entry of GATES) {
  test(`${entry.name}: a launcher whose interpreter is missing is an error, not "not installed"`, posixOnly, (t) => {
    const fx = repo(t);
    const bin = script(join(fx.scratch, entry.command), '#!/no/such/interpreter\n');
    errored(run(fx, entry, { env: { [entry.binEnv]: bin } }), /ENOEXEC/);

    const absent = run(fx, entry, { env: { [entry.binEnv]: join(fx.scratch, 'absent') } });
    assert.equal(absent.status, 0, absent.stdout + absent.stderr);
    assert.match(absent.stdout, /^SKIPPED: /m);
  });
}

// ── submodules ──────────────────────────────────────────────────────────────

test('a submodule pointer change is reviewed despite diff.ignoreSubmodules', (t) => {
  const fx = repo(t);
  const [first, second] = [fx.git('rev-parse', 'HEAD~1'), fx.git('rev-parse', 'HEAD')];
  const point = (sha) => fx.git('update-index', '--add', '--cacheinfo', `160000,${sha},sub`);
  mkdirSync(join(fx.cwd, 'sub'));
  point(first);
  fx.git('commit', '-qm', 'add pointer');
  fx.git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  fx.git('config', 'diff.ignoreSubmodules', 'all');
  point(second);

  const check = (target) => {
    const got = collectDiff(target, { cwd: fx.cwd });
    assert.equal(got.error, null);
    assert.match(got.diff, new RegExp(`\\+Subproject commit ${second}`), target.kind);
    assert.deepEqual(got.changedFiles, ['sub'], target.kind);
    assert.deepEqual(got.entries.map((e) => e.path), ['sub'], target.kind);
  };
  check({ kind: 'uncommitted' });
  fx.git('-c', 'diff.ignoreSubmodules=none', 'commit', '-qm', 'move pointer');
  check({ kind: 'commit', commit: fx.git('rev-parse', 'HEAD') });
  check({ kind: 'branch', base: 'origin/main' });
});

// ── staged state hidden from `git diff HEAD` ────────────────────────────────

const HIDDEN = {
  'a new file staged then deleted': (fx) => {
    writeFileSync(join(fx.cwd, 'new.txt'), 'staged\n');
    fx.git('add', 'new.txt');
    rmSync(join(fx.cwd, 'new.txt'));
  },
  'an edit staged then deleted': (fx) => {
    writeFileSync(join(fx.cwd, 'safe.txt'), 'staged\n');
    fx.git('add', 'safe.txt');
    rmSync(join(fx.cwd, 'safe.txt'));
  },
  'an edit staged then edited again': (fx) => {
    writeFileSync(join(fx.cwd, 'safe.txt'), 'staged\n');
    fx.git('add', 'safe.txt');
    writeFileSync(join(fx.cwd, 'safe.txt'), 'unstaged\n');
  },
  'an edit staged then reverted': (fx) => {
    writeFileSync(join(fx.cwd, 'safe.txt'), 'staged\n');
    fx.git('add', 'safe.txt');
    writeFileSync(join(fx.cwd, 'safe.txt'), 'Review fixture\n');
  },
  'a deletion staged then recreated untracked': (fx) => {
    fx.git('rm', '-q', 'safe.txt');
    writeFileSync(join(fx.cwd, 'safe.txt'), 'recreated\n');
  },
};

for (const [name, arrange] of Object.entries(HIDDEN)) {
  test(`--uncommitted refuses ${name}`, (t) => {
    const fx = repo(t);
    arrange(fx);
    for (const entry of GATES.slice(0, 2)) {
      errored(run(fx, entry, { args: ['--uncommitted'], env: { [entry.binEnv]: join(fx.scratch, 'absent') } }), /staged/);
    }
  });
}

test('--uncommitted ignores a staged file whose only difference is its cached timestamp', (t) => {
  const fx = repo(t);
  const file = join(fx.cwd, 'safe.txt');
  writeFileSync(file, 'staged edit\n');
  fx.git('add', 'safe.txt');
  const past = new Date(Date.now() - 60000);
  utimesSync(file, past, past);
  fx.git('config', 'diff.autoRefreshIndex', 'false');
  const got = collectDiff({ kind: 'uncommitted' }, { cwd: fx.cwd });
  assert.equal(got.error, null);
  assert.match(got.diff, /^[+]staged edit$/m);
  assert.deepEqual(got.changedFiles, ['safe.txt']);
});

test('--uncommitted accepts staged additions, deletions and renames that are visible', (t) => {
  const fx = repo(t);
  writeFileSync(join(fx.cwd, 'new.txt'), 'new\n');
  fx.git('add', 'new.txt');
  fx.git('mv', 'safe.txt', 'moved.txt');
  assert.equal(collectDiff({ kind: 'uncommitted' }, { cwd: fx.cwd }).error, null);
  fx.git('rm', '-qf', 'moved.txt');
  assert.equal(collectDiff({ kind: 'uncommitted' }, { cwd: fx.cwd }).error, null);
});

// ── preview on a pipe ───────────────────────────────────────────────────────

test('a large preview survives a slow pipe reader', posixOnly, (t) => {
  const fx = repo(t);
  writeFileSync(join(fx.cwd, 'big.txt'), `${'preview line\n'.repeat(25000)}last preview line\n`);
  fx.git('add', 'big.txt');
  fx.git('commit', '-qm', 'big');
  for (const [entry, flag] of [[GATES[0], '--print-prompt'], [GATES[1], '--print-prompt']]) {
    const result = spawnSync('sh', ['-c', `"$0" "$@" | { sleep 2; cat; }`, process.execPath,
      entry.path, '--commit', 'HEAD', '--implementer', entry.implementer, flag], {
      cwd: fx.cwd, encoding: 'utf8', env: gateTestEnv({}), timeout: 60000, maxBuffer: 16 * 1024 * 1024,
    });
    assert.match(result.stdout, /\+last preview line/, `${entry.name}: ${result.stdout.length} bytes arrived`);
  }
});

// ── claude gate alignment ───────────────────────────────────────────────────

const LATIN1 = Buffer.from([0x63, 0x61, 0x66, 0xe9, 0x0a]);

test('claude refuses a diff that is not valid UTF-8', (t) => {
  const fx = repo(t);
  writeFileSync(join(fx.cwd, 'safe.txt'), LATIN1);
  fx.git('commit', '-qam', 'latin1');
  errored(run(fx, GATES[0], { args: ['--commit', 'HEAD', '--print-prompt'] }), /not valid UTF-8/);
});

test('claude refuses a new file that is not valid UTF-8', (t) => {
  const fx = repo(t);
  writeFileSync(join(fx.cwd, 'latin1.txt'), LATIN1);
  errored(run(fx, GATES[0], { args: ['--uncommitted', '--print-prompt'] }), /latin1\.txt.*not valid UTF-8/);
});

test('claude validates a new file larger than one read chunk', (t) => {
  const fx = repo(t);
  const big = join(fx.cwd, 'big.txt');
  const args = ['--uncommitted', '--print-prompt'];
  // A three-byte character straddles every chunk boundary.
  writeFileSync(big, '€'.repeat(100000));
  assert.equal(run(fx, GATES[0], { args }).status, 0);
  writeFileSync(big, Buffer.concat([Buffer.from('€'.repeat(100000)), LATIN1]));
  errored(run(fx, GATES[0], { args }), /big.txt.*not valid UTF-8/);
  writeFileSync(big, Buffer.from('€').subarray(0, 2));
  errored(run(fx, GATES[0], { args }), /big.txt.*not valid UTF-8/);
});

test('claude validates a new file too large to hold as one string', (t) => {
  const fx = repo(t);
  const huge = join(fx.cwd, 'huge.txt');
  writeFileSync(huge, '');
  truncateSync(huge, 540 * 1024 * 1024);
  const result = run(fx, GATES[0], { args: ['--uncommitted', '--print-args'] });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('claude skips only on a shell message naming the launcher itself', (t) => {
  const fx = repo(t);
  const name = `stub${isWin ? '.cmd' : '.sh'}`;
  const notFound = (what) => (isWin
    ? `'${what}' is not recognized as an internal or external command,\n`
    : `sh: 1: ${what}: not found\n`);
  const attempt = (message) => run(fx, GATES[0], { env: { CLAUDE_GATE_BIN: failingStub(fx.scratch, 'stub', message) } });

  for (const message of [notFound('node'), notFound(`vendor-${name}`), "ENOENT: no such file or directory, open 'x'\n"]) {
    errored(attempt(message));
  }
  const own = attempt(notFound(basename(name)));
  assert.equal(own.status, 0, own.stdout + own.stderr);
  assert.match(own.stdout, /^SKIPPED: /m);
});

// ── test teardown ───────────────────────────────────────────────────────────

test('a gate work directory lands under the root this test process removes', (t) => {
  const fx = repo(t);
  const result = run(fx, GATES[0], { env: { CLAUDE_GATE_BIN: failingStub(fx.scratch, 'stub', 'boom\n') } });
  const log = /transcript -> (.*)/.exec(result.stderr)[1];
  assert.ok(log.startsWith(TEST_TEMP), log);
});

test('stub teardown ends the whole process tree and removes the directory', {
  skip: isWin ? false : 'only a Windows shim leaves its child behind',
}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'afk-tree-'));
  const pidFile = join(dir, 'pid');
  const js = join(dir, 'hang.cjs');
  writeFileSync(js, `require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid));
setInterval(() => {}, 1000);
`);
  spawn(process.execPath, [js], { cwd: dir, detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 200 && !existsSync(pidFile); i += 1) await new Promise((done) => setTimeout(done, 50));
  const pid = Number(readFileSync(pidFile, 'utf8'));

  removeStubDir(dir);

  assert.equal(existsSync(dir), false);
  assert.throws(() => process.kill(pid, 0), /ESRCH/);
});

// ── submodule contents, dirtiness, and lookup permissions ───────────────────

function withSubmodule(t) {
  const fx = repo(t);
  const sub = join(fx.cwd, 'sub');
  const inner = (...args) => execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com',
    '-c', 'commit.gpgsign=false', ...args], { cwd: sub, encoding: 'utf8' }).trim();
  mkdirSync(sub);
  inner('init', '-q', '--template=');
  const commit = (text) => {
    writeFileSync(join(sub, 'nested.txt'), text);
    inner('add', 'nested.txt');
    inner('commit', '-qm', 'nested');
    return inner('rev-parse', 'HEAD');
  };
  const point = (sha) => fx.git('update-index', '--add', '--cacheinfo', `160000,${sha},sub`);
  point(commit('first nested content\n'));
  fx.git('commit', '-qm', 'add submodule');
  return { ...fx, sub, commit, point };
}

test('diff.submodule=diff never puts nested file contents in the review', (t) => {
  const fx = withSubmodule(t);
  const sha = fx.commit('second nested content\n');
  fx.point(sha);
  fx.git('config', 'diff.submodule', 'diff');
  const check = (target) => {
    const { diff, error } = collectDiff(target, { cwd: fx.cwd });
    assert.equal(error, null);
    assert.match(diff, new RegExp(`[+]Subproject commit ${sha}`), target.kind);
    assert.doesNotMatch(diff, /nested content/, target.kind);
  };
  check({ kind: 'uncommitted' });
  fx.git('commit', '-qm', 'move pointer');
  check({ kind: 'commit', commit: fx.git('rev-parse', 'HEAD') });
  check({ kind: 'branch', base: 'HEAD~1' });
});

test('a dirty submodule does not hide a staged pointer that matches its checkout', (t) => {
  const fx = withSubmodule(t);
  fx.point(fx.commit('second nested content\n'));
  writeFileSync(join(fx.sub, 'nested.txt'), 'uncommitted nested content\n');
  const { diff, error } = collectDiff({ kind: 'uncommitted' }, { cwd: fx.cwd });
  assert.equal(error, null);
  assert.match(diff, /-dirty$/m);
});

test('a PATH directory that cannot be searched is a launch failure, not an absent CLI', {
  skip: isWin || process.getuid() === 0 ? 'needs POSIX permissions as a non-root user' : false,
}, (t) => {
  const fx = repo(t);
  const locked = join(fx.scratch, 'locked');
  script(join(locked, 'claude'), '#!/bin/sh\n');
  chmodSync(locked, 0o000);
  t.after(() => existsSync(locked) && chmodSync(locked, 0o755));
  try {
    errored(run(fx, GATES[0], { env: { PATH: [locked, ...hostPath('claude')].join(':') } }), /EACCES/);
    const later = script(join(fx.scratch, 'bin', 'claude'), '#!/bin/sh\n');
    assert.equal(resolveCliBin('claude', { env: { PATH: `${locked}:${dirname(later)}` } }), later);
  } finally {
    chmodSync(locked, 0o755);
  }
});

test('a PATH entry that is a symlink loop is a launch failure, not an absent CLI', posixOnly, (t) => {
  const fx = repo(t);
  const loop = join(fx.scratch, 'loop');
  mkdirSync(loop, { recursive: true });
  symlinkSync('claude', join(loop, 'claude'));
  errored(run(fx, GATES[0], { env: { PATH: [loop, ...hostPath('claude')].join(':') } }), /failed to start/);
  const later = script(join(fx.scratch, 'bin', 'claude'), '#!/bin/sh\n');
  assert.equal(resolveCliBin('claude', { env: { PATH: `${loop}:${dirname(later)}` } }), later);
});

// ── launcher identity, lookup cost, and a read-only index ───────────────────

test('a shell message naming a same-named file elsewhere is not the launcher missing', () => {
  const bin = join(tmpdir(), 'one', isWin ? 'claude.cmd' : 'claude');
  const other = join(tmpdir(), 'two', basename(bin));
  const say = (what) => (isWin
    ? `'${what}' is not recognized as an internal or external command,\n`
    : `sh: 1: ${what}: not found\n`);
  assert.equal(shellReportsMissing(say(bin), bin), true);
  assert.equal(shellReportsMissing(say(basename(bin)), bin), true);
  assert.equal(shellReportsMissing(say(other), bin), false);
});

test('lookup stops at the first executable PATH entry', posixOnly, (t) => {
  const fx = repo(t);
  const first = script(join(fx.scratch, 'a', 'claude'), '#!/bin/sh\n');
  const probed = [];
  const exists = (candidate) => {
    probed.push(candidate);
    return existsSync(candidate);
  };
  const env = { PATH: `${dirname(first)}:/afk-unreachable/one:/afk-unreachable/two` };
  assert.equal(resolveCliBin('claude', { env, exists }), first);
  assert.deepEqual(probed, [first]);
});

test('collecting an uncommitted diff never rewrites the index', (t) => {
  const fx = repo(t);
  const file = join(fx.cwd, 'safe.txt');
  const index = join(fx.cwd, '.git', 'index');
  writeFileSync(file, 'staged edit\n');
  fx.git('add', 'safe.txt');
  for (const setting of ['false', 'true']) {
    const past = new Date(Date.now() - 60000);
    utimesSync(file, past, past);
    fx.git('config', 'diff.autoRefreshIndex', setting);
    const before = readFileSync(index);
    assert.equal(collectDiff({ kind: 'uncommitted' }, { cwd: fx.cwd }).error, null, setting);
    assert.deepEqual(readFileSync(index), before, `diff.autoRefreshIndex=${setting}`);
  }
});

// Collects in a child process, so the temp directory and index come from its environment.
function collectUncommitted(cwd, { from, env = {}, tmp } = {}) {
  const target = new URL('../lib/gate/target.mjs', import.meta.url).href;
  const code = `const { collectDiff } = await import(${JSON.stringify(target)});
const result = collectDiff({ kind: 'uncommitted' }, { cwd: process.argv[1] });
console.log(JSON.stringify({ error: result.error, changedFiles: result.changedFiles }));`;
  const temp = tmp ? { TMPDIR: tmp, TEMP: tmp, TMP: tmp } : {};
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code, cwd], {
    cwd: from, encoding: 'utf8', timeout: 20000, env: { ...process.env, ...temp, ...env },
  }));
}

test('a relative temp directory still collects through the private index', (t) => {
  const fx = repo(t);
  const nested = join(fx.cwd, 'nested');
  mkdirSync(nested);
  mkdirSync(join(fx.scratch, 'tmp'));
  writeFileSync(join(fx.cwd, 'added.txt'), 'added\n');
  fx.git('add', 'added.txt');
  assert.deepEqual(collectUncommitted(nested, { from: fx.scratch, tmp: 'tmp' }), { error: null, changedFiles: ['added.txt'] });
});

test('a temp directory inside the worktree keeps the private index out of the inventory', (t) => {
  const fx = repo(t);
  const tmp = join(fx.cwd, 'tmp');
  mkdirSync(tmp);
  assert.deepEqual(collectUncommitted(fx.cwd, { tmp }), { error: null, changedFiles: [] });
  writeFileSync(join(tmp, 'real.txt'), 'real\n');
  assert.deepEqual(collectUncommitted(fx.cwd, { tmp }), { error: null, changedFiles: ['tmp/real.txt'] });
});

test('an index path that is not a regular file is a collection error', (t) => {
  const fx = repo(t);
  const dir = join(fx.scratch, 'index-dir');
  mkdirSync(dir);
  assert.match(collectUncommitted(fx.cwd, { env: { GIT_INDEX_FILE: dir } }).error, /a private copy of the index/);
});

test('an index path that is a FIFO fails without waiting for a writer', { skip: isWin ? 'needs a POSIX FIFO' : false }, (t) => {
  const fx = repo(t);
  const fifo = join(fx.scratch, 'index-fifo');
  execFileSync('mkfifo', [fifo]);
  assert.match(collectUncommitted(fx.cwd, { env: { GIT_INDEX_FILE: fifo } }).error, /a private copy of the index: .*not a regular file/);
});

test('a linked worktree collects through a copy of its own index', (t) => {
  const fx = repo(t);
  const linked = join(fx.scratch, 'linked');
  fx.git('worktree', 'add', '-q', linked);
  writeFileSync(join(linked, 'added.txt'), 'added\n');
  execFileSync('git', ['add', 'added.txt'], { cwd: linked });
  const index = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-path', 'index'], { cwd: linked, encoding: 'utf8' }).trim();
  const before = readFileSync(index);
  const result = collectDiff({ kind: 'uncommitted' }, { cwd: linked });
  assert.equal(result.error, null);
  assert.deepEqual(result.changedFiles, ['added.txt']);
  assert.deepEqual(readFileSync(index), before);
});

test('an uncommitted edit that keeps the cached size and time is still collected', (t) => {
  const fx = repo(t);
  const file = join(fx.cwd, 'safe.txt');
  const index = join(fx.cwd, '.git', 'index');
  fx.git('config', 'core.trustctime', 'false');
  const stamp = new Date(Math.floor(Date.now() / 1000) * 1000 - 60000);
  writeFileSync(file, 'first\n');
  utimesSync(file, stamp, stamp);
  fx.git('commit', '-qam', 'base');
  writeFileSync(file, 'other\n');
  utimesSync(file, stamp, stamp);
  // Only git's check of entries as new as the index file can see this edit.
  utimesSync(index, stamp, stamp);
  const result = collectDiff({ kind: 'uncommitted' }, { cwd: fx.cwd });
  assert.equal(result.error, null);
  assert.deepEqual(result.changedFiles, ['safe.txt']);
});
