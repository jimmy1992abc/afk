// The standing-key reader against real config files: what stands, and why not.

import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { STANDING_KEYS, readStanding, standingKey } from './standing.mjs';

const NOW = new Date('2026-12-26T12:00:00Z');
const GRANT = 'the operator, 2026-12-25 ~23:08Z: every master may do this';

function withConfig(standing, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'standing-'));
  try {
    const path = join(dir, 'config.md');
    writeFileSync(path, `# afk config\n\n## merge\npolicy: leave-open\n\n## standing\n${standing}\n\n## invariants\npool-prompt-binds: off\n`);
    return fn(path);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const read = (standing, key) => withConfig(standing, (path) => standingKey(path, key, NOW));

test('a key stands with a valid value and a grant line that gives its UTC time', () => {
  const ruling = read(`pool-prompt-binds: on   # comment\npool-prompt-binds-grant: ${GRANT}`, 'pool-prompt-binds');
  assert.equal(ruling.stands, true);
  assert.equal(ruling.value, 'on');
  assert.equal(ruling.grant, GRANT);
  assert.equal(ruling.grantedAt, '2026-12-25T23:08:00.000Z');
});

test('each form of a UTC time in a grant line is read, and a time without a zone is not one', () => {
  for (const time of ['2026-12-25T23:08Z', '2026-12-25T23:08:11Z', '2026-12-25 23:08 UTC', '2026-12-25 ~23:08Z', '2026-12-25T23:08:11.120Z', '2026-12-25 23:08 UTC - said once']) {
    assert.equal(read(`session-limit: 5\nsession-limit-grant: the operator, ${time}`, 'session-limit').stands, true, time);
  }
  for (const time of ['2026-12-25 23:08', '2026-12-25', '23:08Z', '2026-02-30T10:00Z', '2026-12-25T25:00Z', '2026-12-25T23:08+11:00', '2026-12-25 23:08 UTC+11', '2026-12-25 23:08 UTC -5', '2026-12-25T23:08Z+1']) {
    const ruling = read(`session-limit: 5\nsession-limit-grant: the operator, ${time}`, 'session-limit');
    assert.equal(ruling.stands, false, time);
    assert.match(ruling.reason, /grant line gives no UTC time/, time);
  }
});

test('a key that does not stand says which line is at fault', () => {
  const cases = [
    ['pool-prompt-binds: on', /no pool-prompt-binds-grant line/],
    ['pool-prompt-binds: on\npool-prompt-binds-grant:', /no pool-prompt-binds-grant line/],
    [`pool-prompt-binds: yes\npool-prompt-binds-grant: ${GRANT}`, /value "yes" is not one of on, off/],
    [`pool-prompt-binds:\npool-prompt-binds-grant: ${GRANT}`, /no value/],
    [`pool-prompt-binds-grant: ${GRANT}`, /no value/],
    [`pool-prompt-binds: on\npool-prompt-binds-grant: ${GRANT}\npool-prompt-binds: off`, /pool-prompt-binds is set twice/],
    [`pool-prompt-binds: on\npool-prompt-binds-grant: ${GRANT}\npool-prompt-binds-grant: ${GRANT}`, /pool-prompt-binds-grant is set twice/],
    ['pool-prompt-binds: on\npool-prompt-binds-grant: the operator, 2026-12-27T10:00Z', /granted in the future/],
  ];
  for (const [text, reason] of cases) {
    const ruling = read(text, 'pool-prompt-binds');
    assert.equal(ruling.stands, false, text);
    assert.match(ruling.reason, reason, text);
  }
});

test('an absent key, section or file is unset, and an unknown key is an error', () => {
  assert.deepEqual(read('', 'session-limit'), { key: 'session-limit', set: false, stands: false, reason: 'unset' });
  assert.equal(standingKey(join(tmpdir(), 'no-such-dir', 'config.md'), 'session-limit', NOW).reason, 'unset');
  assert.throws(() => read('', 'session-limits'), /unknown standing key/);
});

test('each key takes its own values', () => {
  const stands = (key, value) => read(`${key}: ${value}\n${key}-grant: ${GRANT}`, key).stands;
  for (const [key, good, bad] of [
    ['session-limit', ['1', '5', 'off'], ['0', '-1', '2.5', 'on', '05']],
    ['pool-prompt-binds', ['on', 'off'], ['yes', '1', 'on, off']],
    ['gate-ratifies', ['codex', 'codex, kimi', 'off'], ['on', 'codex, gpt', 'codex,,kimi', 'codex, codex', 'codex, off']],
    ['gate-waiver', ['on', 'off'], ['codex']],
    ['waiver-classes', ['removed-code', 'removed-code, page-only', 'off'], ['on', 'Removed code', 'a,,b', 'page-only, off']],
  ]) {
    for (const value of good) assert.equal(stands(key, value), true, `${key}: ${value}`);
    for (const value of bad) assert.equal(stands(key, value), false, `${key}: ${value}`);
  }
});

test('a grant line is kept whole, also after a `#`', () => {
  const words = 'the operator, 2026-12-25 10:00 UTC: every pool, Epic #12 and #14 excluded';
  assert.equal(read(`pool-prompt-binds: on # why\npool-prompt-binds-grant:  ${words} `, 'pool-prompt-binds').grant, words);
  assert.equal(read('session-limit: 5\nsession-limit-grant: on Issue #12, 2026-12-25 10:00 UTC', 'session-limit').stands, true);
  const comment = read('session-limit: 5\nsession-limit-grant: # the operator, 2026-12-25 10:00 UTC', 'session-limit');
  assert.match(comment.reason, /no session-limit-grant line/);
});

test('gate-ratifies takes every reviewer family the plugin ships, and no other', () => {
  const skills = readdirSync(fileURLToPath(new URL('../skills', import.meta.url)));
  const families = skills.map((name) => /^afk-(\w+)-review$/.exec(name)?.[1]).filter((name) => name && name !== 'internal');
  assert.ok(families.length > 5, String(families));
  assert.equal(read(`gate-ratifies: ${families.join(', ')}\ngate-ratifies-grant: ${GRANT}`, 'gate-ratifies').stands, true);
  assert.equal(read(`gate-ratifies: copilot\ngate-ratifies-grant: ${GRANT}`, 'gate-ratifies').stands, false);
});

test('#68 findings, grant changes and what follows a `#`: any change under ## standing changes the id of a ruling', () => {
  const id = (text) => read(text, 'waiver-classes').id;
  const words = 'the operator, 2026-12-25 10:00 UTC: findings on code that Epic #12 deletes';
  const first = id(`waiver-classes: removed-code\nwaiver-classes-grant: ${words}`);
  assert.match(first, /^waiver-classes@[0-9a-f]{8}$/);
  assert.equal(id(`\nwaiver-classes: removed-code  \n\n  waiver-classes-grant: ${words}\n`), first, 'blank lines and indents');
  for (const [text, label] of [
    [`waiver-classes: removed-code, page-only\nwaiver-classes-grant: ${words}`, 'the value'],
    [`waiver-classes: removed-code\nwaiver-classes-grant: ${words.replace('10:00', '10:01')}`, 'the time'],
    [`waiver-classes: removed-code\nwaiver-classes-grant: ${words}, order paths excluded`, 'after a # in the grant line'],
    [`waiver-classes: removed-code # pages only\nwaiver-classes-grant: ${words}`, 'after a # beside the value'],
    [`waiver-classes: removed-code\nwaiver-classes-grant: ${words}\n  order paths excluded`, 'a second line'],
    [`waiver-classes: removed-code\nwaiver-classes-grant: ${words}\n  excluded: order paths`, 'a second line that reads as a key'],
    [`waiver-classes: removed-code\nwaiver-classes-grant: ${words}\n  #13 excluded`, 'a second line that reads as a comment'],
  ]) assert.notEqual(id(text), first, label);
});

test('#68 finding, withdrawal: a key that does not stand has no id', () => {
  for (const text of ['', 'gate-waiver: on', `gate-waiver: on\ngate-waiver-grant: ${GRANT}\ngate-waiver: off`]) {
    assert.equal(read(text, 'gate-waiver').id, undefined, text);
  }
  const on = read(`gate-waiver: on\ngate-waiver-grant: ${GRANT}`, 'gate-waiver').id;
  assert.notEqual(read(`gate-waiver: off\ngate-waiver-grant: ${GRANT}`, 'gate-waiver').id, on);
});

test('readStanding lists every key, and names a line it does not know', () => {
  withConfig(`session-limit: 5\nsession-limit-grant: ${GRANT}\nsesion-limit: 3\nfree text`, (path) => {
    const { rulings, unknown } = readStanding(path, NOW);
    assert.deepEqual(rulings.map((ruling) => ruling.key), Object.keys(STANDING_KEYS));
    assert.deepEqual(rulings.filter((ruling) => ruling.stands).map((ruling) => ruling.key), ['session-limit']);
    assert.deepEqual(unknown, ['sesion-limit', 'free text']);
  });
});

test('the shipped template sets no key', () => {
  const template = fileURLToPath(new URL('../templates/afk-config.example.md', import.meta.url));
  const { rulings, unknown } = readStanding(template, NOW);
  assert.ok(rulings.every((ruling) => !ruling.set));
  assert.deepEqual(unknown, []);
});
