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
    `\`\`\`text\n${LINE}\n${CLOSE_SENTENCE}\n\`\`\`\n\nThe block above is quoted from the docs.`,
    `../x: this master is finished.\n\n${CLOSE_BLOCK}`,
    `a\\b: this master is finished.\n\n${CLOSE_BLOCK}`,
    `${LINE}\n\n\`\`\`\nmore log`,
    `***${LINE}**`,
    '`e-1`: this master is finished.',
    '\u0000x: this master is finished.',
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

test('a master\'s epic id is any one path component, left to its board to confirm', () => {
  for (const id of ['2026-10-03-\u8abf\u6574', '2026-10-03-\u0939\u093f\u0928\u094d\u0926\u0940', '2026-10-03-cafe\u0301', 'e 1', 'e+1~x']) {
    const line = `${id}: this master is finished.`;
    assert.deepEqual(findClosing(`Board.\n\n${line}`), { kind: 'master', id, line }, id);
  }
  assert.equal(findClosing(`.\u96a0\u3057: this master is finished.`), null);
  assert.equal(findClosing(`a/\u8abf\u6574: this master is finished.`), null);
});

test('a fence line counts at any indentation, so a list item\'s fence never swallows the closing line', () => {
  assert.equal(verdict(`Summary:\n\n- Tests:\n\n  \`\`\`sh\n  npm test\n    \`\`\`\n\n${LINE}`), 'ask');
  assert.equal(verdict(`Summary:\n\n- Tests:\n\n    \`\`\`sh\n    npm test\n  \`\`\`\n\n${LINE}`), 'ask');
  assert.equal(verdict(`- Tests:\n\n      ~~~sh\n      npm test\n~~~\n\n${LINE}\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(verdict(`${LINE}\n\n    \`\`\`text\n    ${CLOSE_SENTENCE}\n    \`\`\``), 'ask', 'the block indented four spaces');
});

test('a fence never closed reads as prose, and a stray fence line after the closing line counts as blank', () => {
  assert.equal(verdict(`Summary.\n\n${LINE}\n${CLOSE_SENTENCE}\n\`\`\``), 'ask', 'the opening fence missing');
  assert.equal(verdict(`Summary.\n\n${LINE}\n\n\`\`\`text\n${CLOSE_SENTENCE}`), 'ask', 'the closing fence missing');
  assert.equal(verdict(`Log:\n\`\`\`sh\nnpm test\n\n${LINE}`), 'ask', 'an earlier fence never closed');
  assert.equal(verdict(`\`\`\`\n${LINE}`), 'ask');
  assert.equal(verdict(`${LINE}\n\n\`\`\``), 'ask');
  assert.equal(verdict(`Log:\n~~~\nnpm test\n\n${LINE}\n\n${CLOSE_BLOCK}`), 'pass', 'the block after a fence never closed');
  assert.equal(verdict(`\`\`\`\`\n\`\`\`\nS8 x is finalised.\n\`\`\`\n\n${LINE}\n\n${CLOSE_BLOCK}`), 'pass', 'a shorter fence after a longer stray');
});

test('a matching run of up to three emphasis markers may wrap the closing line', () => {
  assert.equal(verdict(`***${LINE}***\n\n${CLOSE_BLOCK}`), 'pass');
  assert.equal(verdict(`___2026-01-02-epic: this master is finished.___\n\n${CLOSE_BLOCK}`), 'pass');
  assert.deepEqual(findClosing(`***${LINE}***`), { kind: 'session', id: 'S7', line: LINE });
  assert.equal(verdict(`**_${LINE}_**\n\n${CLOSE_BLOCK}`), 'pass', 'mixed markers close in mirror order');
  assert.equal(verdict(`_**2026-01-02-epic: this master is finished.**_\n\n${CLOSE_SENTENCE}`), 'ask');
  assert.equal(findClosing(`*_${LINE}*_`), null, 'not mirrored');
  assert.deepEqual(findClosing('_x: this master is finished.'), { kind: 'master', id: '_x', line: '_x: this master is finished.' });
});

test('emphasis may also wrap the whole line, around a same-line drift', () => {
  assert.deepEqual(findClosing(`Done.\n\n**${LINE} You can close this window now.**`), { kind: 'session', id: 'S7', line: LINE });
  assert.equal(verdict(`**${LINE} You can close this window now.**\n\n${CLOSE_BLOCK}`), 'ask');
  assert.deepEqual(findClosing('_**2026-01-02-epic: this master is finished. You can close this window now.**_'),
    { kind: 'master', id: '2026-01-02-epic', line: '2026-01-02-epic: this master is finished.' });
  assert.equal(findClosing(`**${LINE} You can close this window now.*`), null, 'not mirrored');
});

test('endsWithClose compares the final fence with CLOSE_BLOCK, its one source', () => {
  const source = endsWithClose.toString();
  assert.match(source, /CLOSE_BLOCK/);
  assert.doesNotMatch(source, /```|CLOSE_SENTENCE/);
});

test('stray fence lines count as blank in and after a final fence that opens with the closing line', () => {
  assert.equal(verdict(`Summary.\n\n\`\`\`text\n${LINE}\n\`\`\`text\n${CLOSE_SENTENCE}\n\`\`\``), 'ask');
  assert.equal(verdict(`Summary.\n\n\`\`\`text\n${LINE}\n${CLOSE_SENTENCE}\n\`\`\`\n\`\`\``), 'ask');
});

test('a line that starts with a slash command is an operator act, never close-window text', () => {
  assert.equal(findClosing(`${LINE}\n\n${fence('/clear Close this window (keep Opus)')}`), null, 'a fenced act');
  assert.equal(findClosing(`${LINE}\n\n/clear close the window s3`), null, 'an act as prose');
  assert.equal(findClosing(`${LINE}\n\n   /clear close this window`), null, 'an indented act');
  assert.equal(findClosing(`${LINE} /clear close the window s3`), null, 'an act on the same line');
  assert.equal(verdict(`${LINE}\n\n${CLOSE_SENTENCE}`), 'ask', 'the sentence itself still counts');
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
    epic('2026-10-03-\u0939\u093f\u0928\u094d\u0926\u0940', 'complete');
    assert.equal(closingIdKnown(afk, { kind: 'master', id: '2026-10-03-\u0939\u093f\u0928\u094d\u0926\u0940' }), true, 'an id with combining marks');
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
