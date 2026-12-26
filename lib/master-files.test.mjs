// The two files of a continuous master, read from real directories.

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';

import { GUIDE_LIMIT, STATE_LIMIT, masterOfWindow, mergeWord, readStateFiles, stateFindings, stateOfEpic } from './master-files.mjs';

const NOW = new Date('2026-12-26T12:00:00Z');
const GRANT = 'in force — the operator, in this window, 2026-12-01 09:00 UTC — every change, nothing outside it';
const state = ({ epic = 'e1', window = 'pid:77', wakeups = '| standing | the watcher | b1 |\n| 2026-12-26 12:06Z | stall check | c1 |', pool = '| w1 | a | m | pid:1 | busy S12 |\n| w2 | b | m | pid:2 | free |', sessions = '| S12 | w1 | #5 | r1 | working |' } = {}) => `# Now

epic-id: ${epic}
master: Master [aa]
window: ${window}
updated: 2026-12-26T11:00:00Z

## Wakeups

| When | What | Job |
| --- | --- | --- |
${wakeups}

## Pool

| Window | Address | Model | Key | State |
| --- | --- | --- | --- | --- |
${pool}

## Sessions

| Session | Window | Items | Run | State |
| --- | --- | --- | --- | --- |
${sessions}

## Queue

- None
`;

const roots = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function setup({ guide, files = {}, boards = { e1: 'active' } } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'master-files-')));
  roots.push(root);
  const afkDir = join(root, '.afk');
  mkdirSync(join(afkDir, 'master', 'tools'), { recursive: true });
  if (guide !== undefined) writeFileSync(join(afkDir, 'master', 'guide.md'), guide);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(afkDir, 'master', name), text);
  for (const [id, value] of Object.entries(boards)) {
    mkdirSync(join(afkDir, 'epics', id), { recursive: true });
    writeFileSync(join(afkDir, 'epics', id, 'board.md'), `epic-id: ${id}\nstate: ${value}\nmaster: Master [aa]\n`);
  }
  return afkDir;
}

const findings = (options) => {
  const [file] = readStateFiles(setup({ files: { 'now.md': state(options) } }));
  return stateFindings(file);
};

test('the limits are 15 KB for the guide and 20 KB for a state file', () => {
  assert.deepEqual([GUIDE_LIMIT, STATE_LIMIT], [15 * 1024, 20 * 1024]);
});

test('a project without the files has none, and only now files count', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'master-files-')));
  roots.push(root);
  assert.deepEqual(readStateFiles(join(root, '.afk')), []);
  const afkDir = setup({ guide: 'x', files: { 'now.md': state(), 'now-e2.md': state({ epic: 'e2', window: 'pid:88' }), 'nowhere.md': state(), 'now.md.bak': state(), 'now-.md': state() } });
  assert.deepEqual(readStateFiles(afkDir).map(({ name, epicId, window }) => [name, epicId, window]), [['now-e2.md', 'e2', 'pid:88'], ['now.md', 'e1', 'pid:77']]);
});

test('an epic finds its own state file', () => {
  const afkDir = setup({ files: { 'now.md': state(), 'now-e2.md': state({ epic: 'e2' }) } });
  assert.equal(stateOfEpic(afkDir, 'e2').name, 'now-e2.md');
  assert.equal(stateOfEpic(afkDir, 'e3'), null);
});

test('only the window its state file names, in an active epic, is a master\'s', () => {
  const afkDir = setup({ guide: 'x', files: { 'now.md': state(), 'now-e2.md': state({ epic: 'e2', window: '`pid:88`' }), 'now-e3.md': state({ epic: 'e3', window: 'pid:99' }) }, boards: { e1: 'active', e2: 'active', e3: 'complete' } });
  assert.equal(masterOfWindow(afkDir, 'pid:77').epicId, 'e1');
  assert.equal(masterOfWindow(afkDir, 'pid:88').epicId, 'e2');
  for (const window of ['pid:7', 'pid:1', 'pid:99', '']) assert.equal(masterOfWindow(afkDir, window), null, window);
  assert.equal(masterOfWindow(setup({ files: { 'now.md': state({ window: '' }) } }), ''), null);
  assert.equal(masterOfWindow(setup({ files: { 'now.md': state() }, boards: {} }), 'pid:77'), null);
});

test('the merge word is in force only on one line with its source and its UTC time', () => {
  const read = (guide) => mergeWord(setup({ guide }), NOW);
  for (const line of [`merge-word: ${GRANT}`, `- merge-word: ${GRANT}`, `- merge-word: ${GRANT}\n- Another rule.`, `merge-word: ${GRANT}\n## Next`]) assert.deepEqual(read(`# Guide\n\n## The merge word\n${line}\n`), { inForce: true, value: GRANT }, line);
  for (const [guide, reason] of [
    ['# Guide\n', /no `merge-word:` line/],
    ['merge-word:\n', /says nothing/],
    ['merge-word: withdrawn — the operator, 2026-12-26 10:00 UTC\n', /^withdrawn — the operator/],
    ['merge-word: none\n', /^none$/],
    ['merge-word: in force\n', /no UTC time/],
    ['merge-word: in force — the operator said so\n', /no UTC time/],
    ['merge-word: in force — 2026-12-01 09:00 UTC\n', /names no source/],
    ['merge-word: in force — 2026-12-01 09:00 UTC — every change\n', /names no source/],
    [`merge-word: ${GRANT}; not\n  for a release\n`, /goes on below/],
    [`merge-word: ${GRANT}\nnot for a release\n`, /goes on below/],
    [`merge-word: ${GRANT}, except\n#12 and releases\n`, /goes on below/],
    ['merge-word: in force — the operator, 2026-12-27 09:00 UTC\n', /in the future/],
    ['merge-word: in forceful words — the operator, 2026-12-01 09:00 UTC\n', /neither/],
    ...['merge-word:', '  - merge-word:', '**merge-word:**', '- **Merge-word**:', '> `merge-word`:', 'Merge word:'].map((other) => [`merge-word: ${GRANT}\n\n${other} withdrawn — the operator, 2026-12-26 10:00 UTC\n`, /spells `merge-word:` on 2 lines/]),
    [`**merge-word:** ${GRANT}\n`, /not in its form/],
    [`  merge-word: ${GRANT}\n`, /not in its form/],
  ]) {
    const word = read(guide);
    assert.equal(word.inForce, false, guide);
    assert.match(word.reason, reason, guide);
  }
  assert.match(mergeWord(setup(), NOW).reason, /no guide/);
});

test('a guide that cannot be read is no merge word', () => {
  const afkDir = setup();
  mkdirSync(join(afkDir, 'master', 'guide.md'));
  assert.equal(mergeWord(afkDir, NOW).inForce, false);
  assert.match(mergeWord(afkDir, NOW).reason, /cannot be read/);
});

test('a state file in its form has no finding', () => {
  assert.deepEqual(findings(), []);
  assert.deepEqual(findings({ sessions: '| S12 | w1 | a \\| b | r1 | working |', pool: '| w1 | a | m | pid:1 | S12, since 11:00Z |' }), []);
  const [file] = readStateFiles(setup({ files: { 'now.md': 'epic-id: e1\nwindow: none\n\n## Wakeups\n\n- None\n\n## Pool\n\n- None\n\n## Sessions\n\n- None\n' } }));
  assert.deepEqual(stateFindings(file), []);
});

test('a wakeup needs a date and a UTC time, or `standing`', () => {
  for (const when of ['2026-12-28 after 06:17Z', '2026-12-28T06:17:00Z', '2026-12-28 06:17 UTC', 'standing, the watcher']) {
    assert.deepEqual(findings({ wakeups: `| ${when} | x | y |` }), [], when);
  }
  for (const when of ['Monday evening', '2026-12-28', '06:17Z', '2026-12-28 06:17', '2026-12-28 06:17Zulu', '']) {
    assert.deepEqual(findings({ wakeups: `| ${when} | check the run | y |` }), [`the wakeup "check the run" names no UTC time (${when || 'blank'})`], when);
  }
});

test('a live session and its window name each other', () => {
  assert.deepEqual(findings({ pool: '| w1 | a | m | pid:1 | free |' }), ['S12 is a live session, but ## Pool does not show w1 as busy with it']);
  assert.deepEqual(findings({ sessions: '| S12 | — | #5 | r1 | working |' }), ['S12 is a live session without a window', '## Pool shows w1 busy with S12, which is no live session there']);
  assert.deepEqual(findings({ sessions: '' }), ['## Pool shows w1 busy with S12, which is no live session there']);
  assert.deepEqual(findings({ sessions: '| S12 | w2 | #5 | r1 | working |' }), ['S12 is a live session, but ## Pool does not show w2 as busy with it', '## Pool shows w1 busy with S12, which is no live session there']);
  assert.deepEqual(findings({ sessions: '| the long run | w1 | #5 | r1 | working |' }), ['a row under ## Sessions names no session id (the long run)', '## Pool shows w1 busy with S12, which is no live session there']);
});

test('a session opened outside the pool says so', () => {
  assert.deepEqual(findings({ sessions: '| S12 | w1 | #5 | r1 | working |\n| S13 | outside, uds:x | #6 | r2 | working |' }), []);
  assert.deepEqual(findings({ sessions: '| S12 | w1 | #5 | r1 | working |\n| S13 | w9 | #6 | r2 | working |' }), ['S13 is a live session, but ## Pool does not show w9 as busy with it']);
});

test('a window key the hook could never match, and two files for one epic or window, are findings', () => {
  for (const window of ['unknown', 'pid:77 (editor)', 'pid:']) {
    assert.deepEqual(findings({ window }), [`\`window: ${window}\` is not the key \`pool.mjs key\` prints, so the compaction hook cannot find this master`], window);
  }
  assert.deepEqual(findings({ window: 'none' }), []);
  const files = readStateFiles(setup({ files: { 'now.md': state(), 'now-old.md': state(), 'now-e2.md': state({ epic: 'e2', window: 'none' }), 'now-e3.md': state({ epic: 'e3', window: 'none' }) } }));
  const of = (name) => stateFindings(files.find((file) => file.name === name), files);
  assert.deepEqual(of('now.md'), ['now-old.md has the same `epic-id:`: one of the two is stale', 'now-old.md has the same `window:`: one of the two is stale']);
  assert.deepEqual(of('now-e2.md'), []);
});

test('a file over its limit, a missing field and a section it cannot read are findings', () => {
  const [file] = readStateFiles(setup({ files: { 'now.md': `${state()}\n${'ü'.repeat(STATE_LIMIT / 2)}` } }));
  assert.match(stateFindings(file).join('\n'), /^20\.\d KB, over its limit of 20 KB: trim it before new work$/);
  const [bare] = readStateFiles(setup({ files: { 'now.md': '# Now\n\n## Pool\n\n| Window | Model |\n| --- | --- |\n| w1 | m |\n\n## Sessions\n\nS12 in w1\n' } }));
  assert.deepEqual(stateFindings(bare), [
    'no `epic-id:` line at the top', 'no `window:` line at the top, so the compaction hook cannot find this master',
    'no section ## Wakeups', '## Pool has no table with the columns Window, State', '## Sessions has no table with the columns Session, Window',
  ]);
});
