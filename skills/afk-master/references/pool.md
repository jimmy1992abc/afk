# The window pool

Read before setting up a pool, sending a starter prompt into a pool window,
handling a cleared window, scheduling a wakeup, and after each compaction of a
pool master. Read [board](board.md) and [sessions](sessions.md) for what this
changes there.

A pool is a fixed set of worker windows the operator opens once and keeps,
each on one model. When a session there has been accepted, the operator types
`/clear` in its window, or the window
[clears itself](#a-window-that-clears-itself), and you start the next item in
it. Nothing is pasted:
the operator's only acts in a worker's window are host commands, `/clear` and,
where you ask, `/model`. Without a pool, sessions open and close as the
[starter prompt](sessions.md#starter-prompt) describes.

## Setting it up

Read `pool-prompt-binds` in `.afk/config.md` first. A standing `off`, unless
the operator's later word for this board says otherwise, is the operator's
standing no: set up no pool, ask nothing about one, and offer and post prompts
as the [starter prompt](sessions.md#starter-prompt) describes. Otherwise set a
pool up once the operator agrees to one at [intake](planning.md#intake):

1. **Size.** Recommend as many windows as the
   [session limit](planning.md#session-limit), and how many on each tier the
   item set needs.
2. **Windows.** The operator opens them in this repository, each on its model,
   and names them as they like. Read the peer listing once and record each
   window under `## Pool`. Where the operator has not said which listed windows
   form the pool, or which model each runs, ask once, as one question. Never
   ask the operator to name one.
3. **Standing approval.** Ask once for the operator's standing approval that a
   starter prompt you send into a pool window binds there as if the operator
   pasted it. Record the operator's words, source and time under `## Policy`,
   with a decision id. Without it there is no pool: prompts are offered and
   posted as the [starter prompt](sessions.md#starter-prompt) describes. A
   standing `pool-prompt-binds: on` is that approval: record it with its grant
   as the source and do not ask, under
   [standing rulings](planning.md#standing-rulings).
4. **Markers.** Create `pool/cleared/` in the epic directory, record this
   window's own key under `## Policy`, and arm the
   [watcher](#a-cleared-window).

A pool's epic is a `cycle`, and its master is
[continuous](#a-continuous-master).

## The pool table

`## Pool` holds one row per window:

| Column | Content |
| --- | --- |
| Window | Its name in the peer listing. |
| Address | Its address in the peer listing. |
| Model | The model it runs, with that model's tier. |
| Key | The window key its latest session reported, or `unknown`. |
| State | `free`, `busy S<n>` or `awaiting clear`. |
| Last session | The latest session it held, or `—`. |

A window is `busy S<n>` from the moment its prompt is sent, `awaiting clear`
once its session has shown its close-window block, and `free` once it is
cleared. A session's row under `## Sessions` gives its window's address. A
window gone from the peer listing leaves the pool: tell the operator once, and
treat a session it held as [a lost session](sessions.md#a-lost-session).

## Placing work

A window keeps its model across sessions and no message can change it, so the
model is the routing key. A row goes only to a window of its tier, oldest
first in the confirmed order. A row whose blockers have all landed and been
accepted waits `blocked`, its note naming the tier of window it waits for. Ask
the operator to run it on another tier, or to switch a window with `/model`,
only when no window of its tier will free soon, as one decision.

When a window becomes `awaiting clear`, choose its next row then and save that
row's prompt, so the clear starts it at once: set the row `ready to clear`, its
note naming the window and its model.

A window not yet cleared still carries its last session, which costs tokens
and an earlier compaction. Send into a window not yet cleared only when the
operator asks, and then either say in place of the guard that the earlier
session is finished and accepted and that this is a new session with a new
run-id and worktree, or run the item there as
[a shell](#a-shell-in-a-window-not-cleared), which that section's standing
approval allows too.

## Sending a prompt

1. Read `pool-prompt-binds` in `.afk/config.md` again. Where the pool's
   approval is [withdrawn](#a-withdrawn-approval), send nothing and apply that
   section. Otherwise regenerate the
   [starter prompt](sessions.md#starter-prompt) from the board, with `Label`
   naming the window and `Model` the window's model, and save it.
2. Send the window one message, led by `[S<n> <subject>]`: that this is your
   starter prompt for this window; the prompt file's absolute path and its
   first line; the board's absolute path; the standing approval's decision id,
   with the operator's words and their source, or, where the approval is the
   `pool-prompt-binds` key, the key with its grant line; and the guard, as
   written here. Never send the prompt's text.

   ```text
   If this window holds an earlier session, finished or not, do not start: reply `holding <S#>`.
   ```

3. Set the window `busy S<n>` and its rows `ready`. The next post shows them;
   say nothing else about it.
4. On `holding <S#>`, set the window back to `awaiting clear` and its rows
   `ready to clear`.
5. When the window answers that its check-in failed — the approval withdrawn,
   or another condition not met — set the window back to the state it had
   before the send and record the reason in its rows' note. Where the pool's
   approval is withdrawn, apply [a withdrawn approval](#a-withdrawn-approval).
   Otherwise repair what failed and send again under these steps.

## A shell in a window not cleared

`/clear` stays the rule. While nobody can clear a finished window, it can still
run an item without carrying its old conversation into the work: the window
passes messages, and one fresh subagent does the item. Use this only where the
operator asks for it, or a standing approval for it stands under `## Policy`.

- **Size.** Give it only a [small](planning.md#session-plan) item that asks for
  no more than the prompt cache's lifetime: after a longer wait the window's
  next call writes its whole old context again. The number of items is not
  limited.
- **Host rules.** Repeat in the item's prompt every rule of this host the
  window's old conversation knew, each with its purpose: the subagent knows
  none of them, and a rule without its purpose is kept to the letter only.
- **Route.** The subagent reaches you only through the window. Say so in the
  item's prompt: what the window brings it is your message, a `go` or a
  `rework` included, and it ends its turn with each report or question.
- **State.** The window is `busy S<n>` while the item runs, so that nobody
  clears it then, and `awaiting clear` again after it, so that the operator
  still clears it later. [Accept](acceptance.md) the item like any other
  session's.

Save the item's prompt as for any session. In step 2 of
[sending a prompt](#sending-a-prompt) leave out that it is this window's starter
prompt, and put this in place of the guard:

```text
[S<n> <subject>] Act as a shell for this item. The session this window held is finished and accepted.
Start one fresh subagent on <model> with this line alone: "Read <absolute path of prompts/S<n>.md> whole and do what it says."
Send me each report and question of it word for word. Give the same subagent every later message of mine for this item word for word, a `go` included, and send me what it answers.
Use at most four calls for the item, and two more for each later message. Read no file of the item, review nothing, add nothing and start no second subagent.
```

## A withdrawn approval

The pool's approval is withdrawn by a later word of the operator — a
standing `pool-prompt-binds: off` granted after it, or a withdrawal recorded
under `## Policy` — and an approval that is that key itself is withdrawn once
the key no longer stands `on`. Found at a send, from a failed check-in, or
when the operator's words reach you, it holds for every window until a later
word of the operator restores it, as
[standing rulings](planning.md#standing-rulings) says. Until then send no
prompt into a pool window and set no row `ready to clear`. Every
`ready to clear` row, the rows of a failed check-in, and every row that
becomes eligible while it holds go `ready`, each note saying a session must
be opened for it, and their prompts are offered and posted as the
[starter prompt](sessions.md#starter-prompt) describes. A window keeps its
state, or the one it had before the send, and a session live in it runs on.
Record the withdrawal under `## Policy` with its source and time, and say so
once in the next post.

## A cleared window

The plugin's clear hook writes a marker in `pool/cleared/` when a window in
this repository is cleared, naming that window's key where the host shows one.
Where the host can run a background command that wakes this session when it
exits (Claude Code: a background Bash command), keep the bundled watcher
armed:

```text
node "<plugin-root>/skills/afk-master/pool.mjs" watch <epic directory>
```

It exits, waking you, when a marker appears, when the pool directory is gone,
or after twelve hours. Handle what it printed, then arm it again. Where the
host cannot, read the markers with `list` in place of `watch` at the start of
each turn. For each marker, oldest first:

- **A pool window's key** → that window is `free`: send its `ready to clear`
  row's prompt, or [place](#placing-work) the next row there.
- **A `busy` window's key** → where you told its session that it may close, the
  window is `free` like the one above. Otherwise a live session's context is
  gone while its run stays: tell the operator, and treat it as
  [a lost session](sessions.md#a-lost-session), so it resumes only on the
  operator's word.
- **This window's key, or no pool window's** → nothing to do.
- **No key** → send each `awaiting clear` window that holds a `ready to clear`
  row its prompt; a `holding` answer counts as that window's probe.

Delete each marker once the board records what it did, an unreadable one
included, before arming the watcher again: a marker left in place wakes you
again at once. The operator's word that a window is cleared counts as its
marker.

### Without markers

A pool's markers are unproven until the first one arrives. Where the host runs
no plugin hook, or a window the operator says is cleared left no marker, record
that under `## Policy` and probe instead: sending a `ready to clear` row's
prompt with its guard is the probe. A window gets at most two probes a wait:
the first when its close-window block shows, the second about an hour later.
Then mark it `awaiting clear (probes stopped)` and probe it once more only at
the end of a quiet stretch — a usage-limit pause, a long silence — or when the
operator writes in this window, until it starts. The operator's word, or a
probe the operator asks for, restarts the count. Until the first marker
arrives, also probe once, when the operator next writes here, each window that
waits for a clear with a row ready for it.

### A window that clears itself

Where `pool-self-clear` is [standing](planning.md#standing-rulings), a finished
worker tells you that its window will clear itself, and the marker arrives
without the operator. On that line set the window `awaiting clear` and a
one-shot wakeup for two minutes later. Until the marker arrives, and until that
wakeup at most, send the window nothing, probe it not and post no `/clear` for
it: a message keeps it as it is, and a `/clear` the operator types late would
end the next session there. Without a marker by then, or once the worker tells
you that the window stays, it waits for the operator's `/clear` like any other
window; its closing message may say why.

## Waking

Wake on events: a worker's message, the operator, the watcher, or a one-shot
wakeup set for the earliest check time across the live sessions, as
[the next check](sessions.md#the-next-check) says, for a probe or for a due
time. A recurring self-wake runs only where no watcher can, and only while a
session is live or a row waits for a window; it never stands in for that
wakeup. When neither holds, delete it and say once, in the next post, that
waking stopped and what restarts it: a cleared window, the operator's word or a
worker's message. Create it again when a session goes live.

## A continuous master

A pool master keeps going: the size and compaction steps of
[intake](planning.md#intake) do not apply, because the board, not this
conversation, holds the epic.

- **Write down what the next turn needs**: every decision and approval with
  its source, the pool, each saved prompt, each probe and wakeup with its time,
  and each act the operator has yet to do. What is only in this conversation
  is lost at the next compaction.
- **After each compaction**, record it under `## Policy` with its time, reload
  the board, the saved prompts and the markers, and read the peer listing once
  to reconcile the pool before acting.
- **Hand over in place** when a reload leaves a gap the board cannot close, or
  when the operator asks; see [handover](handover.md#handing-over-in-place).
- **An item the operator adds later** is planned as [planning](planning.md)
  says and queued without a second confirmation: state its tier and its place
  in the queue in one line. It starts when a window of its tier frees.
- **A `next` follow-up** joins the queue only on the operator's word, or under
  a standing approval to queue follow-ups recorded under `## Policy`.
- **Archive the board** as [board](board.md#archiving-the-board) says.
