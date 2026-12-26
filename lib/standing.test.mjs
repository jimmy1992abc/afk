// The standing-key reader against real config files: what stands, why not, and
// what an id of a ruling is bound to.

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
  assert.match(ruling.id, /^pool-prompt-binds@[0-9a-f]{8}$/);
});

test('each form of a UTC time in a grant line is read, and a time without a zone is not one', () => {
  for (const time of ['2026-12-25T23:08Z', '2026-12-25T23:08:11Z', '2026-12-25 23:08 UTC', '2026-12-25 ~23:08Z', '2026-12-25T23:08:11.120Z']) {
    assert.equal(read(`session-limit: 5\nsession-limit-grant: the operator, ${time}`, 'session-limit').stands, true, time);
  }
  for (const time of ['2026-12-25 23:08', '2026-12-25', '23:08Z', '2026-02-30T10:00Z', '2026-12-25T25:00Z', '2026-12-25T23:08+11:00']) {
    const ruling = read(`session-limit: 5\nsession-limit-grant: the operator, ${time}`, 'session-limit');
    assert.equal(ruling.stands, false, time);
    assert.match(ruling.reason, /grant line gives no UTC time/, time);
  }
});

test('a key that does not stand says which line is at fault and carries no id', () => {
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
    assert.equal(ruling.id, undefined, text);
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
    ['gate-ratifies', ['codex', 'codex, kimi', 'off'], ['on', 'codex, gpt', 'codex,,kimi', 'codex, codex']],
    ['gate-waiver', ['on', 'off'], ['codex']],
    ['waiver-classes', ['removed-code', 'removed-code, page-only', 'off'], ['on', 'Removed code', 'a,,b']],
  ]) {
    for (const value of good) assert.equal(stands(key, value), true, `${key}: ${value}`);
    for (const value of bad) assert.equal(stands(key, value), false, `${key}: ${value}`);
  }
});

test('the id of a ruling changes with its value and with its grant line, and with nothing else', () => {
  const id = (text) => read(text, 'gate-ratifies').id;
  const first = id(`gate-ratifies: codex\ngate-ratifies-grant: ${GRANT}`);
  assert.equal(id(`session-limit: 5\n\ngate-ratifies-grant:   ${GRANT}\ngate-ratifies: codex  # why`), first);
  assert.notEqual(id(`gate-ratifies: codex, kimi\ngate-ratifies-grant: ${GRANT}`), first);
  assert.notEqual(id(`gate-ratifies: codex\ngate-ratifies-grant: ${GRANT}, on this page only`), first);
  assert.notEqual(id('gate-ratifies: codex\ngate-ratifies-grant: the operator, 2026-12-25 ~23:09Z: every master may do this'), first);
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
