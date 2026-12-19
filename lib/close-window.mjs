// The close-window block a finished session's last message ends with, and the
// shape of a closing message. One source for the helper that prints the block,
// the Stop hook that checks it, and the tests that pin the docs to it.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { isActiveBoard } from './pool.mjs';

export const CLOSE_SENTENCE = 'You can close this window now, or type /clear to reuse it.';
export const CLOSE_BLOCK = `\`\`\`text\n${CLOSE_SENTENCE}\n\`\`\``;

// Text after the line and its closing emphasis is a same-line drift.
const SESSION_LINE = /^(S\d+)((?: .*?)?) is (finalised|stopped at its checkpoint)\.([*_]{0,3})(?:\s+(.*))?$/;
const MASTER_LINE = /^(.+?): this master is finished\.([*_]{0,3})(?:\s+(.*))?$/;
// Epic ids have no grammar of their own; one path component is all the board
// lookup needs. A leading backtick marks inline code.
const ONE_COMPONENT = /^[^\s./\\\0`][^/\\\0]*$/;
// Only the sentence's own wording, as whole words. A line that starts with a
// slash command is an operator act, such as a master's `/clear <window>`,
// whatever its window name says.
const CLOSE_WORDING = /\bclose (?:this|the) window\b|\/clear to reuse\b/i;
const OPERATOR_ACT = /^\s*\/\S/;
const isCloseText = (line) => !OPERATOR_ACT.test(line) && CLOSE_WORDING.test(line);
// List items are not tracked, so a fence line counts at any indentation.
const FENCE_OPEN = /^[ \t]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)?(`{3,}|~{3,})(.*)$/;
const FENCE_CLOSE = /^[ \t]*(`{3,}|~{3,})[ \t]*$/;

function fenceMarker(line) {
  const open = line.match(FENCE_OPEN);
  return open && !(open[1][0] === '`' && open[2].includes('`')) ? open[1] : null;
}

function closesFence(line, marker) {
  const close = line.match(FENCE_CLOSE);
  return Boolean(close && close[1][0] === marker[0] && close[1].length >= marker.length);
}

// Fences, so a quoted example inside one is never read as prose. A fence line
// with no closing fence after it is a stray, read as prose.
function parse(text) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  const closer = (from, marker) => {
    for (let j = from; j < lines.length; j += 1) if (closesFence(lines[j], marker)) return j;
    return -1;
  };
  // A marker no later line closes rules out every later one at least as long.
  const unclosed = {};
  const items = [];
  for (let i = 0; i < lines.length; i += 1) {
    const marker = fenceMarker(lines[i]);
    let end = -1;
    if (marker && !(marker.length >= unclosed[marker[0]])) {
      end = closer(i + 1, marker);
      if (end === -1) unclosed[marker[0]] = marker.length;
    }
    if (end === -1) {
      items.push({ type: 'prose', text: lines[i], stray: Boolean(marker) });
      continue;
    }
    items.push({ type: 'fence', open: lines[i], close: lines[end], body: lines.slice(i + 1, end) });
    i = end;
  }
  return items;
}

const isBlank = (item) => item.type === 'prose' && !item.text.trim();

function withoutTrailingBlanks(items) {
  let end = items.length;
  while (end > 0 && isBlank(items[end - 1])) end -= 1;
  return items.slice(0, end);
}

// Indented four or more spaces, or by a tab, the line is code, not a closing
// line. Up to three emphasis markers may wrap it, closed in mirror order right
// after it or at the end of the line, around a same-line drift.
function matchClosingLine(raw) {
  if (!/^ {0,3}\S/.test(raw)) return null;
  const body = raw.trim();
  const run = body.match(/^[*_]{0,3}/)[0];
  for (let k = run.length; k >= 0; k -= 1) {
    const close = [...run.slice(0, k)].reverse().join('');
    const forms = [[body.slice(k), close]];
    if (k && body.length > 2 * k && body.endsWith(close)) forms.push([body.slice(k, -k), '']);
    for (const [inner, closeAfterLine] of forms) {
      const session = inner.match(SESSION_LINE);
      if (session && session[4] === closeAfterLine) {
        return { kind: 'session', id: session[1], line: `${session[1]}${session[2]} is ${session[3]}.`, rest: session[5] || '' };
      }
      const master = inner.match(MASTER_LINE);
      if (master && master[2] === closeAfterLine && ONE_COMPONENT.test(master[1])) {
        return { kind: 'master', id: master[1], line: `${master[1]}: this master is finished.`, rest: master[3] || '' };
      }
    }
  }
  return null;
}

// A status line of the closing shape is followed by more of the message; a
// close is followed only by close-window text and stray fence lines, up to a
// fenced close.
function closesTheMessage(after, rest) {
  if (rest && !isCloseText(rest)) return false;
  for (const item of after) {
    if (item.type === 'fence') return item.body.some(isCloseText);
    if (item.text.trim() && !item.stray && !isCloseText(item.text)) return false;
  }
  return true;
}

const describe = ({ kind, id, line }) => ({ kind, id, line });

// The closing line a message ends with, or null when it carries none. A closing
// line opening the final fence comes after any prose line, so it is read first;
// stray fence lines after that fence count as blank.
export function findClosing(text) {
  const items = parse(text);
  const last = items.filter((item) => !isBlank(item) && !item.stray).at(-1);
  if (last?.type === 'fence' && last.body.length) {
    const inside = matchClosingLine(last.body[0]);
    const after = last.body.slice(1).map((line) => ({ type: 'prose', text: line, stray: fenceMarker(line) !== null }));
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
  if (block?.type !== 'fence' || [block.open, ...block.body, block.close.trimEnd()].join('\n') !== CLOSE_BLOCK) return false;
  const above = withoutTrailingBlanks(items.slice(0, -1)).at(-1);
  if (above?.type !== 'prose') return false;
  const line = matchClosingLine(above.text);
  return Boolean(line && !line.rest && line.kind === closing.kind && line.line === closing.line);
}

// A missing path is an answer; an unreadable one throws, so the hook reports it.
const present = (path) => statSync(path, { throwIfNoEntry: false }) !== undefined;

// A worker's id must belong to a live epic, since session numbers can restart in
// a new one; the master's line names its own epic, complete by its final post.
export function closingIdKnown(afkDir, { kind, id }) {
  const epics = join(afkDir, 'epics');
  if (!present(epics)) return false;
  if (kind === 'master') return present(join(epics, id, 'board.md'));
  return readdirSync(epics, { withFileTypes: true }).some((entry) => {
    if (!entry.isDirectory()) return false;
    const board = join(epics, entry.name, 'board.md');
    return present(join(epics, entry.name, 'prompts', `${id}.md`))
      && present(board) && isActiveBoard(readFileSync(board, 'utf8'));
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
