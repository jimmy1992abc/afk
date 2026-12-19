import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { CLOSE_BLOCK, CLOSE_SENTENCE, closeReason, closingIdKnown, endsWithClose, findClosing } from './close-window.mjs';

const LINE = 'S7 pool fix is finalised.';
const fence = (body, info = 'text') => `\`\`\`${info}\n${body}\n\`\`\``;
const verdict = (text) => {
  const closing = findClosing(text);
  return closing ? (endsWithClose(text, closing) ? 'pass' : 'ask') : 'none';
};

test('the block is the operator\'s sentence in a text fence', () => {
  assert.equal(CLOSE_SENTENCE, 'You can close this window now, or type /clear to reuse it.');
  assert.equal(CLOSE_BLOCK, '```text\nYou can close this window now, or type /clear to reuse it.\n```');
});

test('a correct close passes, in each closing form', () => {
  assert.equal(verdict(`Summary of the work.\n\n${LINE}\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(verdict(`${LINE}\n${CLOSE_BLOCK}\n\n  \n`), 'pass');
  assert.equal(verdict(`**${LINE}**\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(verdict(`_${LINE}_\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(verdict(`S7 pool fix is stopped at its checkpoint.\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(verdict(`S12 is finalised.\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(verdict(`2026-01-02-epic: this master is finished.\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(verdict(`Done.\r\n\r\n${LINE}\r\n\r\n${CLOSE_BLOCK.replace(/\n/g, '\r\n')}\r\n`), 'pass');
});

test('findClosing names the id, the kind and the line without emphasis', () => {
  assert.deepEqual(findClosing(`**${LINE}**\n\n${CLOSE_BLOCK}`), { kind: 'session', id: 'S7', line: LINE });
  assert.deepEqual(findClosing(`e-1: this master is finished.\n\n${CLOSE_BLOCK}`),
    { kind: 'master', id: 'e-1', line: 'e-1: this master is finished.' });
});

test('the drifts the issue names are asked about', () => {
  assert.equal(verdict(`Summary.\n\n${LINE}\n\n${CLOSE_SENTENCE}`), 'ask', 'missing fence');
  assert.equal(verdict(`Summary.\n\n${LINE}\n\n${fence('You can close this window now.')}`), 'ask', 'cut short');
  assert.equal(verdict(`${LINE}\n\n${fence('Type /clear to reuse this window.')}`), 'ask', 'reworded');
  assert.equal(verdict(`${LINE}\n\n${CLOSE_BLOCK}\n\nThanks.`), 'ask', 'text after the block');
  assert.equal(verdict(`${LINE}\n\n${fence(CLOSE_SENTENCE, '')}`), 'ask', 'fence without its info string');
  assert.equal(verdict(`Summary.\n\n${LINE}`), 'ask', 'no block');
  assert.equal(verdict(`${LINE}\n\n${CLOSE_BLOCK}\n${CLOSE_BLOCK}`), 'ask', 'a second block');
});

test('the two shapes earlier drift took are asked about', () => {
  assert.equal(verdict(`Summary.\n\n${LINE} ${CLOSE_SENTENCE}`), 'ask', 'sentence on the closing line');
  assert.equal(verdict(`Summary.\n\n**${LINE}** You can close this window now.`), 'ask');
  assert.equal(verdict(`Summary.\n\n${fence(`${LINE}\n${CLOSE_SENTENCE}`)}`), 'ask', 'closing line inside the final fence');
  assert.equal(verdict(`Summary.\n\n${fence(`${LINE}\n${CLOSE_SENTENCE}`)}\n\n`), 'ask');
});

test('a message with no closing line at its end is left alone', () => {
  for (const text of [
    '',
    'All checks are green.',
    `The closing line is \`${LINE}\`, then the block.`,
    `> ${LINE}\n\n${CLOSE_BLOCK}`,
    `- ${LINE}\n\n${CLOSE_BLOCK}`,
    `1. ${LINE}`,
    `| ${LINE} |`,
    `# ${LINE}`,
    `    ${LINE}\n\n${CLOSE_BLOCK}`,
    `\t${LINE}\n\n${CLOSE_BLOCK}`,
    `\`S<n> <subject> is finalised.\` and, below it, the block:\n\n${CLOSE_BLOCK}`,
    'S<n> <subject> is finalised.',
    'S7pool is finalised.',
    'S7 pool fix is finalised',
    'Summary: S7 pool fix is finalised.',
    `${LINE}\n\nNext, S8 starts on the follow-up.`,
    `${LINE}\n\n${fence('/clear S3-window (keep Opus)')}`,
    `${LINE}\n\nS3's window (s3 [abc123]) can be closed.`,
    `${LINE} Next we merge.`,
    `~~~\n${LINE}\n~~~\n\nok`,
    `\`\`\`\`markdown\n${LINE}\n\n${CLOSE_BLOCK}\n\`\`\`\`\n\nThat is the shape to copy.`,
    `\`\`\`\n${LINE}`,
    `\`\`\`text\n${LINE}\n${CLOSE_SENTENCE}\n\`\`\`\n\nThe block above is quoted from the docs.`,
    `../x: this master is finished.\n\n${CLOSE_BLOCK}`,
    `e 1: this master is finished.\n\n${CLOSE_BLOCK}`,
  ]) {
    assert.equal(findClosing(text), null, JSON.stringify(text));
  }
});

test('a closing line that opens the final fence counts only when the fence is close-window text', () => {
  assert.equal(verdict(`Summary.\n\n${fence(LINE)}`), 'ask', 'the closing line alone in the final fence');
  assert.equal(findClosing(`Log:\n\n${fence(`${LINE} Next, S8 starts on the follow-up.\nmore log`, '')}`), null, 'a fenced status log');
  assert.equal(findClosing(`Log:\n\n${fence(`${LINE}\nmore log`, '')}`), null);
});

test('the closing line of the final fence wins over an earlier status line', () => {
  assert.deepEqual(findClosing(`S8 other is finalised.\n\n${fence(`${LINE}\n${CLOSE_SENTENCE}`)}`), { kind: 'session', id: 'S7', line: LINE });
});

test('a fence opened on a list item is tracked, so a later closing line is still read', () => {
  assert.equal(verdict(`Summary:\n\n- Ran:\n- \`\`\`sh\n  npm test\n  \`\`\`\n\n${LINE}`), 'ask');
  assert.equal(verdict(`1. \`\`\`sh\n   npm test\n   \`\`\`\n\n${LINE}\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(findClosing(`- \`\`\`text\n  ${LINE}\n  \`\`\`\n\nMore of the report.`), null, 'a closing line quoted in a list fence');
});

test('the block compares verbatim, with whitespace allowed only after its closing fence', () => {
  assert.equal(verdict(`${LINE}\n\n\`\`\`text  \n${CLOSE_SENTENCE}\n\`\`\``), 'ask');
  assert.equal(verdict(`${LINE}\n\n\`\`\`text\n${CLOSE_SENTENCE}\t\n\`\`\``), 'ask');
  assert.equal(verdict(`${LINE}\n\n\`\`\`text\n${CLOSE_SENTENCE}\n\`\`\`  \n`), 'pass');
});

test('a master\'s epic id may carry the operator\'s own non-ASCII words, within one path component', () => {
  assert.deepEqual(findClosing(`Board.\n\n2026-10-03-調整: this master is finished.`),
    { kind: 'master', id: '2026-10-03-調整', line: '2026-10-03-調整: this master is finished.' });
  assert.equal(findClosing(`.隠し: this master is finished.`), null);
  assert.equal(findClosing(`a/調整: this master is finished.`), null);
});

test('a fence continuing a list item closes up to three spaces past its own column', () => {
  assert.equal(verdict(`Summary:\n\n- Tests:\n\n  \`\`\`sh\n  npm test\n    \`\`\`\n\n${LINE}`), 'ask');
});

test('close-window wording matches whole words only', () => {
  assert.equal(findClosing(`${LINE}\n\nNext, we close the windowing bug.`), null);
  assert.equal(findClosing(`${LINE}\n\nThen we disclose this window of risk.`), null);
});

test('only the last closing-shaped line decides', () => {
  assert.equal(verdict(`${LINE}\n\nMore work followed.\n\nS7 pool fix is stopped at its checkpoint.\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(verdict(`S6 x is finalised.\n\n${CLOSE_BLOCK}\n\n${LINE}\n\nNext step.`), 'none');
});

test('closingIdKnown confirms a session only against an active epic, and a master against its board', () => {
  const afk = join(mkdtempSync(join(tmpdir(), 'close-window-')), '.afk');
  const epic = (id, state, prompts = []) => {
    const dir = join(afk, 'epics', id);
    mkdirSync(join(dir, 'prompts'), { recursive: true });
    writeFileSync(join(dir, 'board.md'), `epic-id: ${id}\nstate: ${state}\nmaster: m\n\n## Policy\n\n- None\n`);
    for (const s of prompts) writeFileSync(join(dir, 'prompts', `${s}.md`), `/afk #1\n\nSession: ${s} — x\n`);
  };
  try {
    assert.equal(closingIdKnown(afk, { kind: 'session', id: 'S7' }), false, 'no epics directory');
    epic('2026-01-01-live', 'active', ['S7']);
    epic('2026-01-01-done', 'complete', ['S9']);
    mkdirSync(join(afk, 'epics', 'stray'), { recursive: true });
    writeFileSync(join(afk, 'epics', 'note.md'), 'not an epic');
    assert.equal(closingIdKnown(afk, { kind: 'session', id: 'S7' }), true);
    assert.equal(closingIdKnown(afk, { kind: 'session', id: 'S9' }), false, 'a complete epic does not confirm a worker');
    assert.equal(closingIdKnown(afk, { kind: 'session', id: 'S5' }), false);
    assert.equal(closingIdKnown(afk, { kind: 'master', id: '2026-01-01-done' }), true, 'the master sets complete before its final post');
    assert.equal(closingIdKnown(afk, { kind: 'master', id: '2026-01-01-gone' }), false);
    assert.equal(closingIdKnown(afk, { kind: 'master', id: 'stray' }), false);
  } finally {
    rmSync(join(afk, '..'), { recursive: true, force: true });
  }
});

test('the reason quotes the closing line and the block, and gives the way out for a message that is not final', () => {
  const reason = closeReason({ kind: 'session', id: 'S7', line: LINE });
  assert.ok(reason.startsWith('[afk-close-window] '));
  assert.ok(reason.includes(`\n${LINE}\n\n${CLOSE_BLOCK}\n`), 'the end to write, verbatim');
  assert.match(reason, /every item is accepted or held at the operator's checkpoint/);
  assert.match(reason, /at wrap-up, after its last session closed/);
  assert.match(reason, /If it is not, write the message again without the closing line\./);
});
