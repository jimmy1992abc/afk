# Running a master session

An operator's guide to [`afk-master`](../skills/afk-master/SKILL.md). The skill
is host-neutral; the host notes at the end are what this repository has
established about one host and how.

## The arrangement

- **You** work through the master session. What you approve there reaches
  every worker on its board. What you type in a worker's window still binds
  that worker, and it shows up on the board from that worker's report.
- **The master** is the product owner. It plans sessions, keeps the board,
  briefs you on decisions and verifies finished work. It writes no code and
  carries out no task: a release or a clean-up you ask for there goes to a
  session.
- **Each worker** is a developer session running `/afk` on its own items. You
  open it by pasting a prompt the master gives you, and close it when it says
  it is finalised.
- **Language.** Talk to the master in the language you prefer. Workers work in
  English; the master translates both ways and passes on a decision with your
  own words beside its translation.

## How the sessions talk

Sessions talk through the host's own cross-session messages; the skill does not
add a protocol on top. Each message is a report or a relay. Scope, policy and
the merge word come only from you: a prompt you pasted, what you say in a
window, or an approval you gave the master, which it relays to its workers.
Each starter prompt says so in its `Approvals` line, so you see it before you
paste. When a message cannot be delivered — a host without messaging, or a
send refused or expired — the master lists what you must carry to which
window, and a worker prints the message for you to carry back.

## A cycle

1. Open a session in the repository and hand over the items:

   ```text
   /afk-master issues 101 102 103 for today
   ```

   Before it plans, the master checks its own window: it should run on the
   host's largest context option and in the host's compact view. If either is
   off, it tells you how to switch and waits.
2. The master reads them and proposes a session plan: how many sessions, which
   items each takes, which model suits each, what starts now and what waits.
   It sizes how many run at once to this machine's memory and load, and
   recommends holding sessions back when there are too many. One master takes
   4 to 6 items, never more than 8; with more, it proposes a split and keeps
   the rest for the next master. Confirm it once.
3. For every session that can start, the master saves a starter prompt and
   tells you in one line which sessions can be opened now. Say yes, or ask for
   a session's prompt by its id, and the master prints it. Open a new session
   with the model and the standard context window the master names, and
   paste. The label is a suggested window name: no session asks you to apply
   it. Each worker creates its own worktree, so sessions run side by side in
   one repository.
4. Workers report their progress and their questions to the master. The
   master briefs you on each decision with its impact and options, and passes
   your answer on with your own words beside its translation. It settles a
   small design question itself, labels the answer as its own judgment and
   tells you in one line; whatever changes a limit, the direction, one of your
   rulings or behaviour you have not decided comes to you.
5. A finished worker shows its item done, and the master verifies it. Under
   `merge-when-green` the worker first runs the project's own pre-landing
   checks and merges a green change with no blocker, and the master verifies
   the merged revision. If you delegated the merge word to the master instead,
   it gives each verified change its go and the worker merges that revision.
   On a pass the master tells the worker, and once every item it holds is
   accepted the worker ends its window with the close-window block. The master
   names that window for you and shows one table of every session with its
   topic, model and progress; you can ask for that table at any time. Its own
   window shows the block only at its end.
6. Items that arrive mid-cycle, or that are too large, are held. With the
   finding classes on, only a defect that does major harm or goes wrong in
   normal use becomes a follow-up; a smaller risk is recorded and left open. If you tell
   the master once to open every follow-up as an Issue, it opens each one
   itself; otherwise it asks you about each. Once the master holds 6 items, or
   after its first compaction, it starts no new item and recommends a new
   master instead. At the end it syncs git, removes the merged branches,
   finished worktrees and test leftovers it may remove, and lists what it
   kept and why. It then prints a prompt that starts the next master with the
   held items and with whatever finished items still owe. You may start that
   next master earlier and give it rows no session has started.

## A window pool

Instead of a fresh window per session, you can keep a fixed set of worker
windows, each on one model, for as long as you like:

1. At intake the master offers a pool. It recommends how many windows to open,
   sized like the session limit, and on which models. Open them in this
   repository, name them as you like, and tell the master which they are.
2. Approve once that a prompt the master sends into a pool window starts there
   as if you had pasted it. From then on you paste nothing. With
   `pool-prompt-binds: on` standing in `.afk/config.md`, no master asks again.
3. The master sends each window its starter prompt. When a session there is
   accepted, its window ends with
   `You can close this window now, or type /clear to reuse it.`, copied from
   a script and checked by the plugin's Stop hook. Type `/clear`, or let the
   window do it: see `pool-self-clear` [below](#rulings-you-give-once).
   The plugin's clear hook tells the master, which sends that window its next
   item for the window's model. A window that still holds a session refuses a
   new one and tells the master.
4. A window waiting for your `/clear` shows in the task list as
   `ready to clear`. What you need to type in worker windows comes in one
   fenced block at the end of a post, and only when it changed.
5. The master keeps going across compactions, because its
   [two files](#two-files-instead-of-a-handover), not its conversation, hold
   the epic. There is no handover to write or paste.

## Two files instead of a handover

A pool master keeps its epic in `.afk/master/`:

- `guide.md`, one for the project: your standing rules, one line each, and the
  merge word on one line of its own. It changes on your word, or for a lesson
  the master marks as its own. Limit: 15 KB.
- `now.md`, the state of this hour: windows, live sessions, the queue, your open
  questions, each wakeup with its time, and what is due later. A finished row
  leaves at once. Limit: 20 KB.

What is finished, and the source of every rule, goes to
`.afk/epics/<epic-id>/log.md`, which is searched and never loaded whole. The
epic's `board.md` keeps only its header and says where the rest is.

- **After a compaction** the master reads both files and goes on. A hook names
  them in its window, and asks the summary for what the state file does not
  hold yet.
- **In a new window**, after a crash, a restart or a change of model, type
  `/afk-master continue`. Nothing has to be prepared. The new master tells the
  live workers its address; a worker asks you first unless
  `pool-prompt-binds: on` [stands](#rulings-you-give-once).
- **To take the merge word back**, say so in any master's window: it is written
  on the guide's line first, and every master of the project reads that line
  before each `go`.

`node "<plugin-root>/skills/afk-master/pool.mjs" state` shows how the merge word
stands, how large the files are, and what in them is out of form. `.afk/` is not
in git, so the guide exists on this machine only; a copy elsewhere is yours to
make.

## When a session goes quiet

A worker that has sent the master nothing for 50 minutes, and is not ready to
close, gets one message: what the master owes it, or a question where it
stands. A question left unanswered for another 50 minutes marks it lost. The
one exception is a worker that said what it waits for, an event or a time: the
master asks it once that has come and it is still quiet.

A usage limit pauses every session on the account, and nothing resumes a
window that stayed open; `auto-resume` acts only when a window is opened. When
the limit resets, send a message in the master's window: the master sends each
paused worker one line to resume.

## When a worker merges by itself

A worker that may merge follows the driver's own merge policy and merge bar,
and merges exactly the head it verified. A recorded risk of
[class D](../skills/afk/references/review-convergence.md#finding-classes) does
not hold it. With `finding-classes: off` under `## review`, a change carrying a
deferred structural finding always waits for you.

## What only you can change

A worker takes its scope, its merge policy and the merge word from the prompt
you pasted, from what you say in its window, and from what you approve in the
master's window. Approve once in the master: widening a worker's scope,
loosening its policy, lifting a stop, delegating the merge word, merging a
verified change, or authorising an outward-facing action. The master relays
your words to every worker the approval reaches. That is every worker on the
board, unless you limit it or it is about one worker's own item. The master
cannot grant any of these on its own judgment.

A few things stay in a worker's own window, and the master never sends you
there with words to type:

- **A confirmation only that window can give**, such as accepting a new master
  after a takeover. The master asks the worker, and the worker shows you one
  choice there: agree, no, or your own words.
- **A relayed approval that disagrees with what you said in that window.** The
  worker shows you the same choice, and until you answer it keeps to the
  narrower of the two.
- **A prompt the host shows there itself**, such as a permission prompt or a
  held message. No message from another session answers one of those.

The merge word is delegated to one master, unless you say that it passes to
every next one. If another session takes the epic over without that, changes
wait for you until you delegate it again; each worker reports to the new master
once you agree to that in its window, or as
[two files](#two-files-instead-of-a-handover) says for a pool.

## Rulings you give once

Some rulings you may want every master to keep without asking again. Put them
under `## standing` in your `.afk/config.md`, each key with its `-grant` line
saying who gave it, when, and the words:

- `pool-prompt-binds: on` — a prompt the master sends into a pool window starts
  there without your ok, and a worker there accepts the epic's new master
  without asking you.
- `session-limit: <n>` — how many worker sessions may be live at once.
- `pool-self-clear: on` — a finished pool window clears itself. After its
  closing message it says so and waits 20 seconds; any message you send in that
  time keeps it. Text you typed but did not send keeps it only in a terminal: an
  editor extension does not show it to the plugin.
- `pool-self-compact: on` — a worker compacts its own conversation while it
  waits for something, with what to keep, and reads its ledger again before it
  goes on. Any message in the 20 seconds before it stops it.
- `master-self-clear: on` — a master with a window pool clears its own window at
  a quiet point and goes on by itself from its [two files](#two-files-instead-of-a-handover).
  It does so only from 150k tokens on, when no `go` is open, no worker waits for
  its word and you have not written there for 30 minutes. It says so and waits
  20 seconds; any message keeps the window. Its earlier posts are then in the
  host's session history, not in the window: its first post after the clear
  shows the live work, what happened since you last wrote there, and each open
  question again with its options. While the key is on, a `/clear` you type
  there does not end the master either: the next message or wakeup has it go on
  from its files. To end one, let it wrap up or close the window.

`node "<plugin-root>/skills/afk-master/pool.mjs" standing` shows which keys
stand and why another does not, for example a grant line without its time in the
form `YYYY-MM-DD HH:MM UTC`.

Tell a master in its window that a ruling holds for every later master and it
shows you the lines to add; you set them. A narrowing or withdrawal, said in
any window, binds that master's board at once, and the master shows you the
lines that make it bind every later master.

## Economy mode

`economy: on`, the default, has every session leave out optional extras —
further critic rounds, re-runs nobody asked for, long reports, and the
strongest model where a lighter one serves — while every required review,
suite and gate still runs. Set `economy: off` under `## economy` to restore
the full set.

## Keeping the board in view

The board is a file, `.afk/epics/<epic-id>/board.md`, or with a pool
`.afk/master/now.md`. Keep it open beside the conversation: it updates as the master writes it, whatever the transcript is
doing. The master also re-posts it at the end of any turn in which a status
changed. A routine post lists only the live sessions' items; the full list
comes at the plan, at the end, and when you ask. When a session finishes, a
table of every session comes: in place of the task list with economy mode on,
above the full list with it off. A post opens with the master's size line, `PBIs <N> of 6 (ceiling 8)`, or with a
pool `Pool <busy> of <N> busy · <k> queued`, and holds two things besides:

- **The task list.** Each item has its issue or PR number, its title, the
  suggested model, a status and a brief of its session. The status is ✅ once
  the master accepted the item, `working` once a session started it,
  `ready to clear` while its prompt waits for a pool window you have yet to
  clear, or `not started`. For an item not started, the brief says why.
- **Your decisions.** Each decision or action waiting on you, one line each.
  The sessions you can open now share one line, and a line counts the
  follow-ups opened as Issues since the last post.

In a pool, a post whose set of worker-window commands changed ends with one
fenced block of them, such as `/clear <window>`.

## Host notes: Claude Code

Established by running it:

- A session's address is its working-directory name plus a short generated
  suffix. It says nothing about the session's work, and the name you give the
  window does not change it.
- `claude --name <label> --model <model>` starts a session with a name and a
  model.
- A message starts a turn in an idle session and waits for the next tool round
  in a busy one. A reply addressed by name reaches the sender.
- The peer listing names the session's own address and drops a session whose
  window was closed.
- `/clear` keeps a window's name and address in the peer listing and does not
  reset its age there, so the listing cannot show that a window was cleared.
- A message, or a scheduled prompt, that says `/clear` arrives as plain text:
  only you, or this plugin's window module, can clear a window. No message changes a window's model either;
  `/model` in that window does.
- `CLAUDE_PID`, visible to a session's tool commands, names that window's
  `claude` process, which outlives `/clear`.
- Background commands, monitors, subagents and scheduled wakeups outlive
  `/clear` in the same process and start turns in the new conversation, with
  their own text alone. A prompt the window module submits right after the clear
  starts a turn there; the `initialUserMessage` of a `SessionStart` hook does
  not. `Stop` hooks are told which of these jobs run. Tried on 2.1.358 and, for
  commands, wakeups and the submitted prompt, on 2.1.327.
- After `/clear`, `SessionStart` hooks run with the source `clear`, and
  `CLAUDE_PID` reaches them; without it, a marker names no window and the master
  falls back to probing.
- The window module works from Claude Code 2.1.327, in the VS Code extension's
  way of running a session. 2.1.300 loads it without the call it needs, 2.1.250
  refuses it and 2.1.120 ignores it; all three leave the window as it is and run
  the plugin's other hooks. It was not tried in a terminal.
- `PreCompact` hooks run before a compaction, typed or automatic, and what they
  print is followed by the summary; `SessionStart` hooks with the source
  `compact` run after it, and their context reaches the next turn. Both get
  `CLAUDE_PID`. No hook can have a file written first. Tried on 2.1.327 and
  2.1.358 in the VS Code extension's way of running a session, automatic
  compaction on 2.1.358 only.

Stated by the host's documentation and not exercised by this repository:

- `/rename <label>` renames a running session.
- Peer messaging needs a recent host version on every session involved.
- Sessions in different permission modes hold each other's messages for
  approval. A host surface that cannot show the approval dialog holds them
  until they expire unless inbound messages are set to be accepted. Run the
  master and its workers in the same permission mode, or set that explicitly.
- Focus view collapses tool calls into summary rows. `/focus` toggles it in
  the terminal, the Focus view toggle does in VS Code, and the `viewMode`
  setting sets the default.
- A `[1m]` model selects the 1M context window; `/model` and `/context` show
  which window a session runs on.

See the host's
[cross-session messaging](https://code.claude.com/docs/en/cross-session-messaging)
and [session](https://code.claude.com/docs/en/sessions) documentation for the
current behaviour.

## What it cannot do

The plugin cannot open, name or close a session. It clears only a finished pool
window or a master's own window, each where you set its key. It does not carry
messages between sessions: the host does. The master and its workers work in
one repository on one machine, so the master can verify each delivered
revision itself. Nothing here enforces the workflow; the sessions follow it
because they read it.
