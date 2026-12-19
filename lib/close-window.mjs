// The close-window block a finished session's last message ends with, and the
// shape of a closing message. One source for the helper that prints the block,
// the Stop hook that checks it, and the tests that pin the docs to it.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { isActiveBoard } from './pool.mjs';

export const CLOSE_SENTENCE = 'You can close this window now, or type /clear to reuse it.';
export const CLOSE_BLOCK = `\`\`\`text\n${CLOSE_SENTENCE}\n\`\`\``;

// An optional emphasis pair may wrap the line; text after it is a same-line drift.
const SESSION_LINE = /^(\*\*|__|\*|_)?(S\d+)((?: .*?)?) is (finalised|stopped at its checkpoint)\.\1(?:\s+(.*))?$/;
// An epic id is one path component, possibly in the operator's own script.
const MASTER_LINE = /^(\*\*|__|\*|_)?([\p{L}\p{N}][\p{L}\p{N}._-]*): this master is finished\.\1(?:\s+(.*))?$/u;
// Only the sentence's own wording, as whole words, so a master's
// `/clear <window>` acts and unrelated prose never count.
const CLOSE_WORDING = /\bclose (?:this|the) window\b|\/clear to reuse\b/i;
// A fence may open at the top level or on a list item; its closing fence may
// be indented up to three spaces past the column its marker opened in.
const FENCE_OPEN = /^( {0,3}|[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+)(`{3,}|~{3,})(.*)$/;
const FENCE_CLOSE = /^([ \t]*)(`{3,}|~{3,})[ \t]*$/;

// CommonMark fences, so a quoted example inside one is never read as prose.
function parse(text) {
  const items = [];
  let fence = null;
  for (const line of String(text).replace(/\r\n?/g, '\n').split('\n')) {
    if (fence) {
      const close = line.match(FENCE_CLOSE);
      if (close && close[1].length <= fence.indent + 3
        && close[2][0] === fence.marker[0] && close[2].length >= fence.marker.length) {
        fence.close = line;
        fence = null;
      } else {
        fence.body.push(line);
      }
      continue;
    }
    const open = line.match(FENCE_OPEN);
    if (open && !(open[2][0] === '`' && open[3].includes('`'))) {
      fence = { type: 'fence', marker: open[2], indent: open[1].length, open: line, close: null, body: [] };
      items.push(fence);
    } else {
      items.push({ type: 'prose', text: line });
    }
  }
  return items;
}

const isBlank = (item) => item.type === 'prose' && !item.text.trim();

function withoutTrailingBlanks(items) {
  let end = items.length;
  while (end > 0 && isBlank(items[end - 1])) end -= 1;
  return items.slice(0, end);
}

// Indented four or more spaces, or by a tab, the line is code, not a closing line.
function matchClosingLine(raw) {
  if (!/^ {0,3}\S/.test(raw)) return null;
  const body = raw.trim();
  const session = body.match(SESSION_LINE);
  if (session) return { kind: 'session', id: session[2], line: `${session[2]}${session[3]} is ${session[4]}.`, rest: session[5] || '' };
  const master = body.match(MASTER_LINE);
  if (master) return { kind: 'master', id: master[2], line: `${master[2]}: this master is finished.`, rest: master[3] || '' };
  return null;
}

// A status line of the closing shape is followed by more of the message; a
// close is followed only by close-window text, up to a fenced close.
function closesTheMessage(after, rest) {
  if (rest && !CLOSE_WORDING.test(rest)) return false;
  for (const item of after) {
    if (item.type === 'fence') return item.body.some((line) => CLOSE_WORDING.test(line));
    if (item.text.trim() && !CLOSE_WORDING.test(item.text)) return false;
  }
  return true;
}

const describe = ({ kind, id, line }) => ({ kind, id, line });

// The closing line a message ends with, or null when it carries none. A closing
// line opening the final fence comes after any prose line, so it is read first.
export function findClosing(text) {
  const items = parse(text);
  const last = withoutTrailingBlanks(items).at(-1);
  if (last?.type === 'fence' && last.close !== null && last.body.length) {
    const inside = matchClosingLine(last.body[0]);
    const after = last.body.slice(1).map((line) => ({ type: 'prose', text: line }));
    if (inside && closesTheMessage(after, inside.rest)) return describe(inside);
  }
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (items[i].type !== 'prose') continue;
    const candidate = matchClosingLine(items[i].text);
    if (!candidate) continue;
    if (closesTheMessage(items.slice(i + 1), candidate.rest)) return describe(candidate);
    break;
  }
  return null;
}

// The closing line alone on the last non-blank line, then the exact block, then
// nothing but whitespace.
export function endsWithClose(text, closing) {
  const items = withoutTrailingBlanks(parse(text));
  const block = items.at(-1);
  if (block?.type !== 'fence' || block.open !== '```text' || block.close?.trimEnd() !== '```'
    || block.body.length !== 1 || block.body[0] !== CLOSE_SENTENCE) return false;
  const above = withoutTrailingBlanks(items.slice(0, -1)).at(-1);
  if (above?.type !== 'prose') return false;
  const line = matchClosingLine(above.text);
  return Boolean(line && !line.rest && line.kind === closing.kind && line.line === closing.line);
}

// A worker's id must belong to a live epic, since session numbers can restart in
// a new one; the master's line names its own epic, complete by its final post.
export function closingIdKnown(afkDir, { kind, id }) {
  const epics = join(afkDir, 'epics');
  if (kind === 'master') return existsSync(join(epics, id, 'board.md'));
  if (!existsSync(epics)) return false;
  return readdirSync(epics, { withFileTypes: true }).some((entry) => {
    if (!entry.isDirectory()) return false;
    const board = join(epics, entry.name, 'board.md');
    return existsSync(join(epics, entry.name, 'prompts', `${id}.md`))
      && existsSync(board) && isActiveBoard(readFileSync(board, 'utf8'));
  });
}

// The hook cannot tell a final message from an interim one, so the reason
// offers both ways out.
export function closeReason({ line }) {
  return [
    '[afk-close-window] This message carries a closing line but does not end with the close-window block.',
    'A closing line belongs only in a session\'s final message: a worker\'s once its master said every item is accepted or held at the operator\'s checkpoint, the master\'s at wrap-up, after its last session closed.',
    'If this is that final message, end it again with the closing line and, below it, this block, verbatim, with nothing after it:',
    '',
    line,
    '',
    CLOSE_BLOCK,
    '',
    'If it is not, write the message again without the closing line.',
    '',
  ].join('\n');
}
