# Running a master session

An operator's guide to [`afk-master`](../skills/afk-master/SKILL.md). The skill
is host-neutral; the host notes at the end are what this repository has
established about one host and how.

## The arrangement

- **You** work through the master session. What you type in a worker's window
  still binds that worker, and it reports it to the master.
- **The master** is the product owner. It plans sessions, keeps the board,
  briefs you on decisions and verifies finished work. It writes no code.
- **Each worker** is a developer session running `/afk` on its own items. You
  open it by pasting a prompt the master gives you, and close it when it says
  it is finalised.
- **Language.** Talk to the master in the language you prefer. Workers work in
  English; the master translates both ways and passes on a decision with your
  own words beside its translation.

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
4. Workers check in, report at stage boundaries and ask through the master.
   The master briefs you on each decision with its impact and options.
5. A finished worker asks the master to check. Under `merge-when-green` the
   worker first runs the project's own pre-landing checks and merges a green
   change with no blocker, and the master verifies the merged revision. If you
   delegated the merge word to the master instead, it gives each verified
   change its go and the worker merges that revision. A worker merges only
   where the forge refuses a change that is behind its base, and never a
   change carrying a deferred structural finding; otherwise the change waits
   for you. On a pass the worker posts that its window can be closed.
6. Items that arrive mid-cycle, or that are too large, are held. At the end the
   master prints a prompt that starts the next master with them and with
   whatever finished items still owe. You may start that next master earlier
   and give it rows; restate to it any authority you delegated.
7. When a master changes, or you change the policy or the merge word, the
   master gives you an update block for each live worker. Paste it into that
   worker's window: a worker takes its master, its policy and a merge word only
   from a block you paste there, never from another session's message.

## Keeping the board in view

The board is a file, `.afk/epics/<epic-id>/board.md`. Keep it open beside the
conversation: it updates as the master writes it, whatever the transcript is
doing. The master also re-posts the board at the end of any turn in which a
status changed.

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

The plugin cannot open, name or close a session. A worker on a host without
peer messaging reports through you: it prints each message as a block for you
to paste to the master. Nothing here enforces the workflow; the sessions follow
it because they read it.
