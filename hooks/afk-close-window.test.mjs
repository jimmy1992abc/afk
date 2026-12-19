// Integration tests for the close-window hook: the real script, Stop-hook
// inputs captured from the host, against real temporary git repositories.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { CLOSE_BLOCK, CLOSE_SENTENCE } from '../lib/close-window.mjs';

const HOOK = fileURLToPath(new URL('./afk-close-window.mjs', import.meta.url));
const HOOKS_JSON = fileURLToPath(new URL('./hooks.json', import.meta.url));
const CAPTURED = JSON.parse(readFileSync(new URL('./fixtures/close-window-stop-inputs.json', import.meta.url), 'utf8'));
const LINE = 'S7 pool fix is finalised.';
const fence = (body) => `\`\`\`text\n${body}\n\`\`\``;

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}

function initRepo() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'close-hook-')));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.email', 'test@example.com');
  git(dir, 'config', 'user.name', 'Test');
  writeFileSync(join(dir, 'a.txt'), 'x\n');
  git(dir, 'add', '.');
  git(dir, 'commit', '-qm', 'init');
  return dir;
}

function epic(root, id, { state = 'active', sessions = [] } = {}) {
  const dir = join(root, '.afk', 'epics', id);
  mkdirSync(join(dir, 'prompts'), { recursive: true });
  writeFileSync(join(dir, 'board.md'), `epic-id: ${id}\nstate: ${state}\nmaster: m\n\n## Policy\n\n- None\n`);
  for (const s of sessions) writeFileSync(join(dir, 'prompts', `${s}.md`), `/afk #1\n\nSession: ${s} — x\n`);
}

function afkRepo() {
  const root = initRepo();
  epic(root, '2026-01-01-live', { sessions: ['S7', 'S9'] });
  epic(root, '2025-12-01-done', { state: 'complete', sessions: ['S4'] });
  return root;
}

// The hook runs from a directory outside any repository and without the host's
// project variable, so no fallback can reach a real .afk/.
const OUTSIDE = realpathSync(mkdtempSync(join(tmpdir(), 'close-hook-outside-')));

function runHook(input, env = {}) {
  const childEnv = { ...process.env, CLAUDE_PROJECT_DIR: undefined, ...env };
  for (const [key, value] of Object.entries(childEnv)) if (value === undefined) delete childEnv[key];
  const raw = typeof input === 'string' ? input : JSON.stringify(input);
  return spawnSync(process.execPath, [HOOK], { input: raw, encoding: 'utf8', env: childEnv, cwd: OUTSIDE });
}

const stop = (cwd, message, extra = {}) => ({ ...CAPTURED['first-stop'], cwd, last_assistant_message: message, ...extra });
const cleanup = (...dirs) => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); };

function assertSilentPass(r, label) {
  assert.equal(r.status, 0, label);
  assert.equal(r.stdout, '', label);
  assert.equal(r.stderr, '', label);
}

function assertAsked(r, line, label) {
  assert.equal(r.status, 2, label);
  assert.equal(r.stdout, '', label);
  assert.ok(r.stderr.startsWith('[afk-close-window] '), label);
  assert.ok(r.stderr.includes(`\n${line}\n\n${CLOSE_BLOCK}\n`), label);
  assert.match(r.stderr, /If it is not, write the message again without the closing line\./, label);
}

function assertSkipped(r, label) {
  assert.equal(r.status, 0, label);
  assert.equal(r.stdout, '', label);
  assert.match(r.stderr, /^\[afk-close-window\] SKIPPED: /, label);
  assert.equal(r.stderr.trim().split('\n').length, 1, label);
}

test('the captured first stop, a closing line with no block, is asked about', () => {
  const root = afkRepo();
  try {
    assertAsked(runHook({ ...CAPTURED['first-stop'], cwd: root }), 'S9 demo is finalised.');
  } finally {
    cleanup(root);
  }
});

test('the captured continued stop, which ends with the block, passes silently', () => {
  const root = afkRepo();
  try {
    assertSilentPass(runHook({ ...CAPTURED['continued-stop'], cwd: root }));
  } finally {
    cleanup(root);
  }
});

test('a correct close passes silently, for a worker and for the master', () => {
  const root = afkRepo();
  try {
    assertSilentPass(runHook(stop(root, `Summary.\n\n${LINE}\n\n${CLOSE_BLOCK}`)));
    assertSilentPass(runHook(stop(root, `**S7 pool fix is stopped at its checkpoint.**\n\n${CLOSE_BLOCK}\n`)));
    assertSilentPass(runHook(stop(root, `Board.\n\n2026-01-01-live: this master is finished.\n\n${CLOSE_BLOCK}`)));
  } finally {
    cleanup(root);
  }
});

test('each drift of a confirmed close is asked about', () => {
  const root = afkRepo();
  try {
    const drifts = {
      'missing fence': `Summary.\n\n${LINE}\n\n${CLOSE_SENTENCE}`,
      'cut short': `Summary.\n\n${LINE}\n\n${fence('You can close this window now.')}`,
      reworded: `${LINE}\n\n${fence('Type /clear to reuse this window.')}`,
      'text after the block': `${LINE}\n\n${CLOSE_BLOCK}\n\nThanks.`,
      'no block': `Summary.\n\n${LINE}`,
      'sentence on the closing line': `Summary.\n\n${LINE} ${CLOSE_SENTENCE}`,
      'closing line inside the final fence': `Summary.\n\n${fence(`${LINE}\n${CLOSE_SENTENCE}`)}`,
      'an earlier status line, then the fenced close': `S5 other is finalised.\n\n${fence(`${LINE}\n${CLOSE_SENTENCE}`)}`,
      'after a fence on a list item': `Summary:\n\n- \`\`\`sh\n  npm test\n  \`\`\`\n\n${LINE}`,
    };
    for (const [label, message] of Object.entries(drifts)) assertAsked(runHook(stop(root, message)), LINE, label);
    assertAsked(runHook(stop(root, `Board.\n\n2026-01-01-live: this master is finished.\n\n${CLOSE_SENTENCE}`)),
      '2026-01-01-live: this master is finished.', 'master without its fence');
  } finally {
    cleanup(root);
  }
});

test('a turn the host already continued is not asked again', () => {
  const root = afkRepo();
  try {
    assertSkipped(runHook(stop(root, `${LINE}\n\n${CLOSE_SENTENCE}`, { stop_hook_active: true })));
  } finally {
    cleanup(root);
  }
});

test('a status line followed by an operator act whose window name carries the wording passes silently', () => {
  const root = afkRepo();
  try {
    assertSilentPass(runHook(stop(root, `${LINE}\n\n${fence('/clear Close this window (keep Opus)')}`)));
  } finally {
    cleanup(root);
  }
});

test('a host that sends no boolean stop_hook_active is never asked, so it cannot loop', () => {
  const root = afkRepo();
  try {
    const { stop_hook_active: _flag, ...withoutFlag } = stop(root, `${LINE}\n\n${CLOSE_SENTENCE}`);
    for (const [label, input] of [['missing', withoutFlag], ['a string', { ...withoutFlag, stop_hook_active: 'false' }], ['null', { ...withoutFlag, stop_hook_active: null }]]) {
      const r = runHook(input);
      assertSkipped(r, label);
      assert.match(r.stderr, /stop_hook_active/, label);
    }
  } finally {
    cleanup(root);
  }
});

test('a message without a confirmed closing line at its end passes silently', () => {
  const root = afkRepo();
  try {
    const messages = {
      empty: '',
      'no closing line': 'All checks are green; the PR is Ready.',
      'quoted in backticks': `The closing line is \`${LINE}\`, then the block:\n\n${CLOSE_BLOCK}`,
      'quoted in a blockquote': `> ${LINE}\n\n${CLOSE_SENTENCE}`,
      'in a list': `- ${LINE}\n\n${CLOSE_SENTENCE}`,
      'indented code': `    ${LINE}\n\n${CLOSE_SENTENCE}`,
      'quoted in a nested fence': `\`\`\`\`markdown\n${LINE}\n\n${CLOSE_BLOCK}\n\`\`\`\`\n\nThat is the shape to copy.`,
      'status line, then prose': `${LINE}\n\nNext, S8 starts on the follow-up.`,
      'status line, then prose that is not close-window wording': `${LINE}\n\nNext, we close the windowing bug.`,
      'fenced status log': `Log:\n\n${fence(`${LINE} Next, S8 starts on the follow-up.\nmore log`)}`,
      'status line, then operator acts': `${LINE}\n\n${fence('/clear S3-window (keep Opus)')}`,
      'unknown session': `S5 other is finalised.\n\n${CLOSE_SENTENCE}`,
      'session of a complete epic': `S4 old is finalised.\n\n${CLOSE_SENTENCE}`,
      'unknown epic': `2026-01-01-gone: this master is finished.\n\n${CLOSE_SENTENCE}`,
    };
    for (const [label, message] of Object.entries(messages)) assertSilentPass(runHook(stop(root, message)), label);
  } finally {
    cleanup(root);
  }
});

test('a master\'s closing line with a non-ASCII epic id is confirmed by its board', () => {
  const root = afkRepo();
  try {
    for (const id of ['2026-10-03-\u8abf\u6574', '2026-10-03-\u0939\u093f\u0928\u094d\u0926\u0940', '2026-10-03 two words']) {
      epic(root, id);
      const line = `${id}: this master is finished.`;
      assertAsked(runHook(stop(root, `Board.\n\n${line}`)), line, id);
      assertSilentPass(runHook(stop(root, `Board.\n\n${line}\n\n${CLOSE_BLOCK}`)), id);
    }
  } finally {
    cleanup(root);
  }
});

// Windows does not deny the owner read via chmod, and root ignores it.
const cannotDenyRead = process.platform === 'win32' || (typeof process.getuid === 'function' && process.getuid() === 0);

test('an unreadable .afk/ or epics/ passes with one SKIPPED line for both kinds', { skip: cannotDenyRead }, () => {
  const root = afkRepo();
  const master = '2026-01-01-live: this master is finished.';
  try {
    for (const dir of [join(root, '.afk', 'epics'), join(root, '.afk')]) {
      chmodSync(dir, 0o000);
      try {
        for (const [kind, message] of [['session', `${LINE}\n\n${CLOSE_SENTENCE}`], ['master', `${master}\n\n${CLOSE_SENTENCE}`]]) {
          const r = runHook(stop(root, message));
          assertSkipped(r, `${dir} ${kind}`);
          assert.match(r.stderr, /\.afk\/ could not be read \(EACCES\)/, `${dir} ${kind}`);
        }
      } finally {
        chmodSync(dir, 0o755);
      }
    }
  } finally {
    cleanup(root);
  }
});

test('a partially upgraded install, the hook without its lib, passes with one SKIPPED line', () => {
  const root = afkRepo();
  const plugin = mkdtempSync(join(tmpdir(), 'close-hook-alone-'));
  try {
    mkdirSync(join(plugin, 'hooks'));
    const alone = join(plugin, 'hooks', 'afk-close-window.mjs');
    copyFileSync(HOOK, alone);
    const r = spawnSync(process.execPath, [alone], { input: JSON.stringify(stop(root, `${LINE}\n\n${CLOSE_SENTENCE}`)), encoding: 'utf8', cwd: OUTSIDE });
    assertSkipped(r);
    assert.match(r.stderr, /ERR_MODULE_NOT_FOUND/);
  } finally {
    cleanup(root, plugin);
  }
});

test('a master\'s closing line is confirmed by its board after the epic is complete', () => {
  const root = afkRepo();
  try {
    const line = '2025-12-01-done: this master is finished.';
    assertAsked(runHook(stop(root, `Board.\n\n${line}`)), line);
    assertSilentPass(runHook(stop(root, `Board.\n\n${line}\n\n${CLOSE_BLOCK}`)));
  } finally {
    cleanup(root);
  }
});

test('a closing-shaped line with no .afk/ found passes with one SKIPPED line', () => {
  const bare = initRepo();
  try {
    assertSkipped(runHook(stop(bare, `${LINE}\n\n${CLOSE_SENTENCE}`)));
    assertSilentPass(runHook(stop(bare, 'No closing line here.')), 'nothing to confirm, nothing to say');
  } finally {
    cleanup(bare);
  }
});

test('an input without a string last_assistant_message passes with one SKIPPED line', () => {
  const root = afkRepo();
  try {
    const { last_assistant_message: _, ...without } = stop(root, '');
    assertSkipped(runHook(without));
    assertSkipped(runHook(stop(root, null)));
  } finally {
    cleanup(root);
  }
});

test('malformed input passes with one SKIPPED line', () => {
  assertSkipped(runHook('not json'));
  assertSkipped(runHook('null'));
});

test('a linked worktree confirms the id through the main tree', () => {
  const root = afkRepo();
  const linked = join(realpathSync(tmpdir()), `close-hook-linked-${process.pid}-${Date.now()}`);
  try {
    git(root, 'worktree', 'add', '-q', linked, '-b', 'feature');
    assertAsked(runHook(stop(linked, `${LINE}\n\n${CLOSE_SENTENCE}`)), LINE);
  } finally {
    cleanup(linked, root);
  }
});

test('a cwd that is gone falls back to the project directory', () => {
  const root = afkRepo();
  try {
    const r = runHook(stop(join(root, 'removed-worktree'), `${LINE}\n\n${CLOSE_SENTENCE}`), { CLAUDE_PROJECT_DIR: root });
    assertAsked(r, LINE);
  } finally {
    cleanup(root);
  }
});

test('the plugin registers the hook for Stop', () => {
  const hooks = JSON.parse(readFileSync(HOOKS_JSON, 'utf8')).hooks.Stop;
  assert.ok(Array.isArray(hooks), 'Stop hooks registered');
  const entry = hooks.find((h) => h.hooks.some((x) => x.command.includes('afk-close-window.mjs')));
  assert.ok(entry, 'close-window hook registered');
  assert.equal(entry.matcher, undefined);
  assert.equal(entry.hooks.length, 1);
  assert.equal(entry.hooks[0].type, 'command');
  assert.equal(entry.hooks[0].command, 'node "${CLAUDE_PLUGIN_ROOT}/hooks/afk-close-window.mjs"');
  assert.ok(entry.hooks[0].timeout <= 10);
});

test.after(() => cleanup(OUTSIDE));
