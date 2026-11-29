# Running a master session

An operator's guide to [`afk-master`](../skills/afk-master/SKILL.md). The skill
is host-neutral; the host notes at the end are what this repository has
established about one host and how.

## The arrangement

- **You** talk to the master session only.
- **The master** is the product owner. It plans sessions, keeps the board,
  briefs you on decisions and verifies finished work. It writes no code.
- **Each worker** is a developer session running `/afk` on its own items. You
  open it by pasting a prompt the master gives you, and close it when it says
  it is finalised.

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
   and paste.
4. Workers check in, report at stage boundaries and ask through the master.
   The master briefs you on each decision with its impact and options.
5. A finished worker asks the master to check. On a pass the worker posts that
   its window can be closed.
6. Items that arrive mid-cycle, or that are too large, are held. At the end the
   master prints a prompt that starts the next master with them.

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
