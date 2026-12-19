#!/usr/bin/env node
// afk-close-window.mjs — plugin-level Stop hook.
//
// A finished session ends its last message with a closing line and the
// close-window block, and a window that writes the block from memory drifts.
// This hook checks a message that ends with a confirmed closing line and asks
// once for the end again when the block is missing, altered or followed by
// anything.
//
// Contract: reads the hook JSON from stdin, never writes stdout. Exit 2 with
// the reason on stderr asks for the end again; every other outcome exits 0.
// A message without a confirmed closing line at its end is left alone, and
// input the hook cannot read passes with one bounded stderr line, because a
// hook that cannot read a message must not block it.

const TAG = '[afk-close-window]';

function skip(reason) {
  process.stderr.write(`${TAG} SKIPPED: ${String(reason).slice(0, 200)}\n`);
  return 0;
}

async function main() {
  // A partially upgraded install must not crash the host before the catch runs.
  const [{ closeReason, closingIdKnown, endsWithClose, findClosing }, { hookAfkDir }, { readStdin }] = await Promise.all([
    import('../lib/close-window.mjs'), import('../lib/pool.mjs'), import('../lib/hook-input.mjs'),
  ]);
  let data;
  try {
    data = JSON.parse(await readStdin());
  } catch {
    return skip('hook input is not JSON');
  }
  const text = data?.last_assistant_message;
  if (typeof text !== 'string') return skip('the host sent no last_assistant_message');

  const closing = findClosing(text);
  if (!closing) return 0;
  const afkDir = hookAfkDir(data.cwd);
  if (!afkDir) return skip('a closing-shaped line, but no .afk/ found from the session\'s directories');
  let known;
  try {
    known = closingIdKnown(afkDir, closing);
  } catch (error) {
    return skip(`a closing-shaped line, but .afk/ could not be read (${error.code || error.name || 'unknown'})`);
  }
  if (!known) return 0;
  if (endsWithClose(text, closing)) return 0;
  // Asking again on a turn the host already continued could loop, and without
  // the flag a continued turn looks like a first stop.
  if (data.stop_hook_active === true) return skip('the closing message still lacks the close-window block; asked once already');
  if (data.stop_hook_active !== false) return skip('the host sent no boolean stop_hook_active');

  process.stderr.write(closeReason(closing));
  return 2;
}

main()
  .then((code) => { process.exitCode = code; })
  .catch((error) => {
    process.exitCode = skip(`hook dependency or execution failure (${error.code || error.name || 'unknown'})`);
  });
