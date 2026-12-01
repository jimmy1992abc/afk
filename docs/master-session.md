# Running a master session

An operator's guide to [`afk-master`](../skills/afk-master/SKILL.md). The skill
is host-neutral; the host notes at the end are what this repository has
established about one host and how.

## The arrangement

- **You** work through the master session. What you approve there reaches
  every worker on its board. What you type in a worker's window still binds
  that worker, and it shows up on the board from that worker's report.
- **The master** is the product owner. It plans sessions, keeps the board,
  briefs you on decisions and verifies finished work. It writes no code.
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

2. The master reads them and proposes a session plan: how many sessions, which
   items each takes, which model suits each, what starts now and what waits.
   It sizes how many run at once to this machine's memory and load, and
   recommends holding sessions back when there are too many. Confirm it once.
3. For every session that can start, the master saves a starter prompt and
   tells you in one line which sessions can be opened now. Say yes, or ask for
   a session's prompt by its id, and the master prints it. Open a new session,
   name it with the label the prompt gives, select the model, and paste. Each
   worker creates its own worktree, so sessions run side by side in one
   repository.
4. Workers report their progress and their questions to the master. The
   master briefs you on each decision with its impact and options, and passes
   your answer on with your own words beside its translation.
5. A finished worker shows its item done, and the master verifies it. Under
   `merge-when-green` the worker first runs the project's own pre-landing
   checks and merges a green change with no blocker, and the master verifies
   the merged revision. If you delegated the merge word to the master instead,
   it gives each verified change its go and the worker merges that revision.
   On a pass the master tells the worker, and once every item it holds is
   accepted the worker posts that its window can be closed.
6. Items that arrive mid-cycle, or that are too large, are held. If you tell
   the master once to open every follow-up as an Issue, it opens each one
   itself; otherwise it asks you about each. At the end the
   master prints a prompt that starts the next master with them and with
   whatever finished items still owe. You may start that next master earlier
   and give it rows no session has started.

## When a worker merges by itself

A worker that may merge follows the driver's own merge policy and merge bar,
and merges exactly the head it verified. A change carrying a deferred
structural finding always waits for you.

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

The merge word is delegated to one master. If another session takes the epic
over, changes wait for you until you delegate it again; each worker reports to
the new master once you agree to that in its window.

## Keeping the board in view

The board is a file, `.afk/epics/<epic-id>/board.md`. Keep it open beside the
conversation: it updates as the master writes it, whatever the transcript is
doing. The master also re-posts it at the end of any turn in which a status
changed. A post holds two things and nothing else:

- **The task list.** Each item has its issue or PR number, its title, the
  suggested model, a status and a brief of its session. The status is ✅ once
  the master accepted the item, `working` once a session started it, or
  `not started`. For an item not started, the brief says why.
- **Your decisions.** Each decision or action waiting on you, one line each.
  The sessions you can open now share one line, and a line counts the
  follow-ups opened as Issues since the last post.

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

The plugin cannot open, name or close a session, and it does not carry
messages between sessions: the host does. The master and its workers work in
one repository on one machine, so the master can verify each delivered
revision itself. Nothing here enforces the workflow; the sessions follow it
because they read it.
