# The close-window block from one source, checked by a Stop hook

Issue #70. A finished session's last message ends with a closing line and a
fenced close-window block. The block exists only as text in two references,
the model writes it from memory, and nothing checks what it wrote: the
sentence gets reworded or cut, or loses its fence. The operator asked for one
fixed sentence that comes from a script, always saying in full that the
window can be closed or cleared, always in a fenced block.

## Contract

Acceptance criteria:

1. **One source.** `lib/close-window.mjs` exports the sentence and the block
   (fence included). No other code defines them; tests import them.
2. **A helper prints it.** `node "<plugin-root>/skills/afk-master/pool.mjs"
   close-block` prints exactly the block and a newline, and exits 0.
3. **The docs point at the helper.** The worker's
   [Finishing](../../../skills/afk-master/references/worker.md#finishing) and the master's
   [Ending the epic](../../../skills/afk-master/references/board.md#ending-the-epic)
   tell the window to run the helper and end the message with its output,
   verbatim, with nothing after it. Each still quotes the block once, and a
   test asserts that quote equals the module's constant.
4. **A Stop hook checks a closing message.** `hooks/afk-close-window.mjs`,
   registered for `Stop`:
   - reads the message the turn ended with from the host's
     `last_assistant_message`;
   - treats it as a closing message only when it carries a closing line —
     `S<n> <subject> is finalised.`, `S<n> <subject> is stopped at its
     checkpoint.` or `<epic-id>: this master is finished.` — at the end of
     the message, and the repository's `.afk/` confirms the id: an `active`
     epic holds `prompts/S<n>.md`, or `epics/<epic-id>/board.md` exists. The
     line is a prose line outside code fences, indented at most three spaces,
     up to three emphasis markers around it, closed in mirror order right
     after it or at the end of the line, allowed. At the end means
     everything after it is close-window text — blank lines, stray fence
     lines, and prose lines or fenced blocks
     that carry the sentence's own wording (`close this window`, `close the
     window` or `/clear to reuse`) — until such a fenced block, after which
     anything may follow. A master's operator acts (`/clear <window>`) are
     not close-window text: a line, or same-line text after a closing line,
     that starts with a slash command is an act, whatever its arguments say. Two drift shapes also count:
     close-window text on the same line after the closing line, and the
     closing line as the first line of a fenced block that ends the message
     and whose other lines are close-window text; that last shape is read first, since it
     comes after any prose line;
   - passes a closing message whose closing line stands alone on the last
     non-blank line before the block, with only whitespace after the block;
   - otherwise exits 2 with a reason giving both ways out, with "final" in
     the references' own terms: a worker's final message comes once the
     master said every item is accepted or held at the operator's
     checkpoint, the master's at wrap-up after its last session closed; a
     final message ends with the closing line and the block, quoted; any
     other message is written again without the closing line. On a
     turn the host already continued for a Stop hook (`stop_hook_active`) it
     asks no second time and leaves one `SKIPPED` line; it asks only when
     that flag is `false`, and any other value passes with one `SKIPPED`
     line;
   - leaves every other message alone: exit 0, no output, including an
     empty `last_assistant_message`;
   - never writes stdout; malformed input, a `last_assistant_message` that
     is not a string, a closing-shaped line with no `.afk/` found or with an
     unreadable one, or a missing dependency exits 0 with one bounded
     `SKIPPED` stderr line.
5. **Tests against real input.** Stop-hook inputs captured from the host and
   reduced to the fields read, with these messages: a correct close, a
   missing fence, a reworded sentence, text after the block, the sentence on
   the closing line, the closing line inside the final fence, a message with
   no closing line, closing lines in backticks, quotes, lists, indented code
   and nested fences, a closing-shaped status line followed by more prose or
   by a fenced block of operator acts (both pass), an id `.afk/` does not
   confirm, a session of a `complete` epic (passes),
   the second ask, an empty message, and an input without the field.
6. **Release.** Version 1.4.2 synced to every manifest, release notes, and
   the hook named where the plugin's hooks are described.

Invariants: a message without a confirmed closing line at its end is never
blocked, and one with such a line is asked once, with a way out that keeps a
message that is not final as it was, less that line; the
sentence stays exactly `You can close this window now, or type /clear to
reuse it.` inside a ```` ```text ```` fence; when the block is shown is
unchanged.

Non-goals: when a closing message is due; the master's plain-text
`S<n>'s window can be closed` line; hosts that do not run Claude Code hooks;
a window that writes no closing line at all, which no hook can tell from an
interim message.

Causal boundary: the new module and hook, `pool.mjs`, the two doc sections,
the hook registration, their tests, and the release files. The candidate
`.afk/` lookup of `afk-pool-clear.mjs` moves into `lib/pool.mjs` so both hooks
share it, unchanged. The three hooks share one stdin reader,
`lib/hook-input.mjs`, which decodes the host's input whole, so a character
split across chunks stays intact in the existing hooks too.

## Design choices

**The hook is the checking part, and it asks once.** A window can skip the
helper as easily as it can misquote the block, so the helper and the docs
remove the reason to write the block from memory, and the hook checks what
was written. It is a host hook (level 2 within its own run): it sees only a
message that carries a closing line, only where the host runs the plugin's
hooks, and it fails open.

**What makes a message a closing message.** Each closing line has a fixed
shape and starts its line. Quoted examples sit inside backticks or code
fences, so a line that starts with a backtick or lies in a fence is not a
closing line, except the first line of a fence that ends the message, read as
a close written inside the block. A shape alone could still match ordinary prose in an unrelated
repository, so the id must also be known to that repository's `.afk/`: every
worker session has a saved starter prompt `prompts/S<n>.md`, and the master's
line names its epic directory: any one path component, since epic ids have
no grammar of their own, and the board lookup confirms it. Session numbers can restart in a new epic, so
a worker's line counts only against an `active` epic: a worker closes before
its master's wrap-up, and a live session never moves epics. The master's own
line needs only its board, because the master sets `complete` in the same
write as its final post. Fences are read without tracking list items: a line
of three or more backticks or tildes, at any indentation or after a list
marker, opens one, and the next line of only the same character, at least as
long, closes it, so nested, tilde and list fences stay quoted. A fence line
with no closing fence after it is a stray and reads as prose; after a closing
line it counts as blank, so a close missing one of its fences is still asked
about. A closing line indented as code is not one.
The block compares verbatim; only whitespace after its closing fence is
allowed. Close-window wording matches whole words. Up to
three emphasis markers around the line, closed in mirror order right after
it or at the end of the line around a same-line drift, are tolerated, since a
bold or italic closing line is still one.

**Only a closing line at the end counts.** A closing message ends with its
closing line and the close; a status line of the same shape is followed by
more of the message. So everything after a candidate line must be
close-window text up to a fenced close, which still covers the issue's
drifts: a missing fence, a reworded sentence (in a fence or not, if it
keeps the sentence's own wording), text after the block, and no block at
all. The two shapes earlier drift took also count: close-window text on the
same line after the closing line, and the closing line inside the fence that
ends the message, under the same rule for the fence's other lines. A master's operator acts name `/clear` too, so only the
sentence's own wording counts, never a bare `/clear`. A closing-shaped line
that ends a status message is still asked about, with the way out below.

**Known misses, kept for no false block:** a worker's close after its epic was
set `complete` (the master may close an epic once each session was told it
can close); a turn whose last act is a tool call, which leaves the host's
field empty; a closing line followed by a fence or text without the
sentence's own wording (a reworded or empty block), or by other text before
the block; a session whose directory lies in another repository with its own
`.afk/`, which decides first; a closing line written as a heading, list
item or quote; a fence left open earlier, which the next matching fence line
closes, swallowing the closing line as a renderer does; a fence-like line
inside an indented code block, read as a fence line; emphasis inside the
line, around the id or the subject only, or closed before the line's final
period; a reworded block, or same-line text after the closing line, that
starts with a slash command. **Accepted trades:** a message that ends by
quoting a whole close, or a closing line alone, in a fence is asked about, as
a master quoting a worker's closing line would be; a closing-shaped status
line followed only by other uses of the sentence's wording, such as "do not
close this window yet", is asked about.

**The hook cannot judge timing.** A closing-shaped line in an interim report
looks the same as a final one. So the reason never only demands the block:
it says, in the references' own terms, when a message is final, that only a
final one gains the block, and that any other is written again without the
closing line. Either rewrite passes.

**The shape it requires.** The closing line is the last non-blank line before
the block, and nothing but whitespace follows the block. That is what both
references already state; the hook adds no rule of its own.

**Asking once.** Blocking again on a continued turn could loop for as long as
the window keeps failing. A second failure passes with a `SKIPPED` line,
which the host keeps in the transcript's hook record, not in the window. The
host sets `stop_hook_active` for any plugin's Stop hook, so a turn another
hook continued is not asked either: a known miss, kept over a transcript
search for this hook's own earlier reason. Without a boolean flag a
continued turn looks like a first stop, so the hook asks only when the flag
is `false`; any other value passes with a `SKIPPED` line, the same fail-open
rule as for a message it cannot read.

**Reading the message.** The host's `last_assistant_message` is the final
text block, the part shown last; an empty string is a turn that ended
without text and passes silently. A host whose field is not a string gets no
check: the hook passes with a `SKIPPED` line rather than parse a transcript
whose shape and timing were never verified on such a host. A hook that
cannot read the message must not block it, so this fails open by design.

**Cost on every stop.** The common path is a JSON parse and one scan of the
message. The repository lookup, which spawns `git`, runs only when a line has
a closing shape.

**Where the helper lives.** `pool.mjs` already serves window acts and is
already routed to workers for `key`, so `close-block` joins it instead of a
new entry point.

## Host behaviour this relies on

Verified on Claude Code 2.1.327 in a disposable project with a dumping Stop
hook, not assumed:

- Stop input carries `session_id`, `transcript_path`, `cwd`,
  `hook_event_name: "Stop"`, `stop_hook_active` and `last_assistant_message`.
  After a tool call, `last_assistant_message` holds only the text written
  after it.
- Exit 2 with stderr continues the turn: the transcript gains a `user` entry
  with `isMeta: true` reading `Stop hook feedback: …`, the model writes a new
  message, and the next Stop input has `stop_hook_active: true`.
- Exit 0 with stderr shows nothing in the window; the transcript keeps the
  line in that hook's `hook_success` record.

Assumption: a host older than the field sends no `last_assistant_message`;
there the hook checks nothing and says so.

## Risks

| Risk | Mitigation |
| --- | --- |
| A message without a closing line at its end is blocked | Closing shape outside fences, only close-window text after it, the id confirmed by an `active` epic; fixtures for prose, status lines, fenced, indented and backticked mentions. |
| An interim report is pushed to show the block | The reason's second way out: write it again without the closing line. |
| The window loops on the hook | One ask per stop; `stop_hook_active` ends it. |
| `git` hangs past the hook's 10 s timeout | The host cancels the hook, as for the plugin's other hooks, which share that timeout and lookup; no `SKIPPED` line is left. |
| Hook cost on every stop | `git` runs only on a closing shape. |
| A host changes the input shape | A missing field passes with a reason; nothing blocks on input it cannot read. |

## Test plan

- `lib/close-window.test.mjs`: detection (each closing form, emphasis,
  fences at any indentation, stray fence lines, indentation, backticks, the
  two drift shapes, unknown shapes, epic ids in any script), the end-shape
  check, the id confirmation.
- `lib/hook-input.test.mjs`: a character split across stdin chunks is
  decoded whole.
- `hooks/afk-close-window.test.mjs`: the real script on captured fixtures in a
  temporary git repository with an epic; exit code, stderr and stdout for every
  case in criterion 5; registration in `hooks.json`.
- `skills/afk-master/pool.test.mjs`: `close-block` output.
- `scripts/master-session-rules.test.mjs`: the quoted block equals the
  constant, and both sections name the helper and the hook.
- `hooks/afk-pool-clear.test.mjs`: unchanged, guarding the shared lookup.
