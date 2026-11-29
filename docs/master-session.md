# Running a master session

An operator's guide to [`afk-master`](../skills/afk-master/SKILL.md). The skill
is host-neutral; the host notes at the end are what this repository has
established about one host and how.

## The arrangement

- **You** work through the master session. What you type in a worker's window
  still binds that worker, and it shows up on the board from that worker's
  report.
- **The master** is the product owner. It plans sessions, keeps the board,
  briefs you on decisions and verifies finished work. It writes no code.
- **Each worker** is a developer session running `/afk` on its own items. You
  open it by pasting a prompt the master gives you, and close it when it says
  it is finalised.
- **Language.** Talk to the master in the language you prefer. Workers work in
  English; the master translates both ways and passes on a decision with your
  own words beside its translation.

## How the sessions stay in step

Everything the sessions know about each other is a file under
`.afk/epics/<epic-id>/`. The master writes a board and one orders file per
worker in its own directory, `M1/`. Each worker writes one report in its own
directory, `S<n>/`. Each side reads the other's file as it stands now.

A message between sessions only says "read your file". If one is lost, held or
repeated, nothing is wrong: the file still says what is true. When a session
cannot be reached, the master asks you to type `read your orders` in that
worker's window, and a worker asks you to type `read S<n>` in the master's.

A waiting session runs nothing, so nothing wakes it by itself. The board's
notes and its list for you say what each row waits on, and a waiting worker
ends its turn by saying what it waits on. If a row sits still, type the words
above in the window it names.

## A cycle

1. Open a session in the repository and hand over the items:

   ```text
   /afk-master issues 101 102 103 for today
   ```

2. The master reads them and proposes a session plan: how many sessions, which
   items each takes, which model suits each, what starts now and what waits.
   Confirm it once.
3. For every session that can start, the master prints a starter prompt. Open
   a new session, name it with the label the prompt gives, select the model,
   and paste. Each worker creates its own worktree, so sessions run side by
   side in one repository.
4. Workers write their progress and their questions into their reports. The
   master briefs you on each decision with its impact and options, and writes
   your answer into that worker's orders.
5. A finished worker shows its item done, and the master verifies it. Under
   `merge-when-green` the worker first runs the project's own pre-landing
   checks and merges a green change with no blocker, and the master verifies
   the merged revision. If you delegated the merge word to the master instead,
   it gives each verified change its go and the worker merges that revision.
   On a pass the worker posts that its window can be closed.
6. Items that arrive mid-cycle, or that are too large, are held. At the end the
   master prints a prompt that starts the next master with them and with
   whatever finished items still owe. You may start that next master earlier
   and give it rows no session has started.

## When a worker merges by itself

A worker merges only through the forge with the verified head pinned, into a
branch the forge protects against a change that is behind its base and that
uses no merge queue. That is what makes the merged tree the tree that was
tested when several sessions land side by side. Without that protection on the
target branch, every change waits for you to merge, whatever the merge policy
says; the master reads the branch's rules at intake and says so in the plan. A
change carrying a deferred structural finding always waits for you.

## What only you can change

A worker takes its scope, its merge policy and the merge word from the prompt
you pasted and from what you say in its window. The master can answer a
worker's question with your decision, narrow what a worker does, and stop it.
It cannot widen a worker's scope, loosen its policy, lift a stop or hand
itself the merge word. For those the master gives you the exact words to say
in that worker's window.

The merge word is delegated to one master. If another session takes the epic
over, changes wait for you until you delegate it again and say so in each
worker's window.

## Keeping the board in view

The board is a file, `.afk/epics/<epic-id>/M1/board.md`. Keep it open beside
the conversation: it updates as the master writes it, whatever the transcript
is doing. A master that takes the epic over writes its own copy under the next
`M` directory and tells you the path. The master also re-posts the board at
the end of any turn in which a status changed.

## Host notes: Claude Code

Established by running it:

- A session's address is its working-directory name plus a short generated
  suffix. It says nothing about the session's work.
- `claude --name <label> --model <model>` starts a session with a name and a
  model.
- A message starts a turn in an idle session and waits for the next tool round
  in a busy one. A reply addressed by name reaches the sender.
- The peer listing names the session's own address and drops a session whose
  window was closed.

Stated by the host's documentation and not exercised by this repository:

- `/rename <label>` renames a running session, and a named session answers to
  its name.
- Peer messaging needs a recent host version on every session involved.
- Sessions in different permission modes hold each other's messages for
  approval. A host surface that cannot show the approval dialog holds them
  until they expire unless inbound messages are set to be accepted. Run the
  master and its workers in the same permission mode, or set that explicitly.
- A focus view collapses tool calls into summary rows.

See the host's
[cross-session messaging](https://code.claude.com/docs/en/cross-session-messaging)
and [session](https://code.claude.com/docs/en/sessions) documentation for the
current behaviour.

## What it cannot do

The plugin cannot open, name or close a session. Sessions must share one
`.afk/` directory on one machine. Nothing here enforces the workflow; the
sessions follow it because they read it.
