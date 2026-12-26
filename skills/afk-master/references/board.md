# The board

The board is the epic's record, kept for the operator. Read before writing,
posting or reloading it, and before taking an epic over. Read
[environment](../../afk/references/environment.md) for the shared `.afk/`
location.

A [continuous](continuous.md) master keeps only the header fields in `board.md`.
Its [files](continuous.md#the-files) hold every other part this reference and
the others name, and those rules apply to a part wherever it stands.

## Where it lives

```text
.afk/epics/<epic-id>/
  board.md
  prompts/S<n>.md
  verify/
  handover.md
  pool/cleared/
  archive/board-<date>.md
```

`pool/` exists only while this master keeps a [pool](pool.md), whose master has
a `log.md` here and no `handover.md`; `archive/` holds what
[archiving](#archiving-the-board) moved.

Epics live apart from `runs/`: a worker's collision check reads every run
ledger, and the master is not a run. Name the epic `<YYYY-MM-DD>-<slug>` — the
UTC date and a slug of the operator's own words for the scope — adding `-2`,
`-3` when the name is taken. A `complete` board is history: never reopen it.

## File shape

The header carries single-line `key: value` fields:

| Field | Content |
| --- | --- |
| `epic-id` | The directory name. |
| `scope` | The item set as the operator first gave it; later rows do not rewrite it. |
| `horizon` | `day` or `cycle`. |
| `state` | `active` until the epic ends, then `complete`. |
| `master` | The current master session's name or address. |
| `paused` | The latest usage-limit pause: the reset time the host reported, and when the resume lines went out; `none` before the first. |
| `updated` | UTC timestamp of the last write. |

A `day` epic ends at the operator's wrap-up. A `cycle` epic stays `active`
across master sessions and is taken over, never replanned.

Then these sections, in order, each `- None` when empty:

| Section | Holds |
| --- | --- |
| `## Policy` | What the operator stated, each with its source: merge policy, who gives the merge word and whether that delegation is standing, with the UTC time of each grant, withdrawal or narrowing, CI mode, constraints, hosts and models, how many sessions may run at once, a standing approval to open every follow-up as an Issue or to fold follow-ups, the stall interval; the session limit chosen, with the readings and their time; this master's size (4–6 PBIs, ceiling 8), its context window and compact view as checked at kickoff, whether it has been compacted, and its drain slot; for a [pool](pool.md), the standing approval to send prompts into its windows and whether clear markers arrive; each standing key of `.afk/config.md` with its grant, and the economy mode with its source; and the project's own gates. An unset value is left out. |
| `## Items` | One row per item. |
| `## Sessions` | One row per session: id, subject, label, address, run-id, worktree and branch, files shared with other sessions, `last heard`, the UTC time of its latest message to the master, and `last sent`, that of the master's latest message to it. |
| `## Needs operator` | What only the operator can do. |
| `## Decisions` | Each decision: id, session, question, outcome, source, time. |
| `## Due later` | What an accepted item still owes: the check, when or on what event it can be read, its source. |

`## Items` columns:

| Column | Content |
| --- | --- |
| Item | The issue or PR id, with its PR's number added once one is opened; `untracked` for a held proposal. Rows of a split item share the id. |
| Title | The item's title, shortened only when long; a stage adds its stage name. The same words everywhere this item is named. |
| Session | Its session id, or `—` when none. |
| Model | The plan's label — the suggested model — as `planned → reported` when the session reports another. |
| Status | One value from the table below. |
| Note | Why it is in that status, in a clause. |

## Needs operator

One entry per thing only the operator can do: a session to open, a decision to
make, a change to review or merge, a choice waiting in a session's window, a
message to carry, a missing prerequisite. Each names its session by id and
subject. An entry never asks the operator to type words in another window: a
confirmation only a worker's window can give reaches the operator there as a
[choice](sessions.md#asking-in-a-workers-window). Never a label or a rename:
a session is paired by the address it reports. Never a window to clear or a
model to set: those are the operator's acts, shown as
[posting the board](#posting-the-board) says. Remove an entry when evidence
shows it resolved, not when it was asked.

## Status

| Status | Meaning | Note must name |
| --- | --- | --- |
| `blocked` | Not started; waits on another item or on the session limit. | The blocking item and its session, or the limit. |
| `ready` | Not started; its prompt is saved and no session has checked in. | That a session must be opened for it, or the pool window its prompt was sent to. |
| `ready to clear` | Not started; its prompt is saved for a pool window that still holds a finished session. | The window and its model. |
| `working` | Its session checked in. | The latest reported stage, and a [stated wait](sessions.md#a-stated-wait) with what ends it. |
| `decision` | Waits on the operator, or on an answer not yet delivered. | The decision id. |
| `review` | Verified ready; waits on the owner's review or merge. | The change to review. |
| `checking` | Reported ready or done; acceptance in progress. | What is being verified. |
| `rework` | Acceptance failed; returned to its session. | The failing evidence. |
| `done` | Accepted. | The delivered revision, and whether its window can be closed. |
| `lost` | Its session is gone or silent with work unfinished. | What was last known. |
| `handover` | Held for the next master. | Why it is held. |

An item that has not started is `blocked`, `ready` or `ready to clear`, never
blank: the operator must be able to tell a dependency from a session nobody
has opened.

## Keeping it current

Write the file first, then speak. A chat copy is a view; after a resume or
[compaction](continuous.md#after-a-compaction) reload the file and never
rebuild the board from the conversation. Refresh `updated` on every write, and
write the board in English: workers and the next master read it.

A status changes only on evidence: a worker's report, a verification result,
an operator decision or a forge reading. Unknown stays unknown rather than
becoming the hoped-for status, and silence is never agreement or completion. A
stage a report shows updates its row's note and is not relayed on its own.

A row that waits on something no worker will report — a check that falls due
later, a change the owner or another epic must land — says so in its note or
under `## Needs operator`, because nothing wakes this session when the wait
ends.

## Posting the board

A post is the operator's view of the board. It holds the size line, the task
list, the operator's section and, when they changed, the operator's acts, and
nothing else: no status count and no other section. The one addition is the
[session table](#the-session-table) when a session finishes. The size line reads
`PBIs <N> of 6 (ceiling 8)`, adding `; compacted: no new PBI` once this master
has been compacted. A pool master's size line is
`Pool <busy> of <N> busy · <k> queued`.

A post takes one of two forms:

- **Live-work post**, the routine one: the task list holds only the rows of
  live sessions — their `working`, `checking`, `decision`, `rework` and
  `review` rows and the rows still queued in those sessions, and every
  `ready to clear` row.
- **Full-list post**: the task list holds every `## Items` row not fully done;
  a `done` row whose session has closed is left out. Post it when a session
  finishes — you told it every item it holds is accepted and it showed its
  close-window block — when the plan is confirmed, at wrap-up, and when the
  operator asks. With economy on, a session finishing gets the session table
  instead, as [economy mode](../../afk/references/economy.md#master) says.

The board file keeps every row; only the post is shorter. The task list has
one row per row shown:

| Column | Shows |
| --- | --- |
| Item | The row's issue or PR number, with its PR once one is opened. |
| Title | The row's title. |
| Model | The suggested model, as the row records it. |
| Status | ✅, `working`, `ready to clear` or `not started`, from the table below. |
| Session | The session id and a brief of where its work stands, from the row's note; for an item not started, why; for a `ready to clear` row, the window and its model. |

| Shown | Board status |
| --- | --- |
| ✅ | `done` |
| `working` | `working`, `decision`, `checking`, `rework`, `review`, `lost`; `handover` once a session started it |
| `ready to clear` | `ready to clear` |
| `not started` | `blocked`, `ready`; `handover` before any session started it |

Below the list, under a heading for the operator:

- each entry under `## Needs operator` on one line — a decision by its id and
  its question — or `None`, save sessions to open, which share one line:
  `S<n> (<subject>) can be opened now`, by id and subject and never with their
  prompts;
- when follow-ups were opened as Issues since the last post, one line naming
  how many and their ids.

What falls due later and needs the operator is already there; the rest travels
in the final post and the handover prompt.

The operator's acts in a worker's window — a `/clear`, a `/model` you asked
for — never sit in prose or in the operator's section, where a repeated line
buries what needs a decision. When that set changed since the last post, end
the post with one fenced block holding only those acts, one a line:

```text
/clear <window> (keep <model>)
```

While the set is unchanged, the `ready to clear` rows carry it and the block is
not shown again.

Post it:

- the full list at the four points above, save a session finishing with
  economy on before wrap-up, which gets the session table in the task list's
  place;
- otherwise the live-work post at the end of any turn in which a row was
  added, a status changed or `## Needs operator` changed — once, however many
  reports that turn handled.

A turn that ends with [a clear of its own](continuous.md#a-clear-of-its-own)
posts nothing: the first turn after the clear posts for it.

Post it in the operator's language: translate the briefs and entries, the
session table's topics and progress included, and keep ids, titles, models and
the shown statuses as written, because the operator matches them against the
tracker and the workers' windows. Put it last in the message so nothing follows
it but the operator's acts or, in the final post, the close-window block.
In a turn that only explains something, with none of those changes, do not
post it: a board repeated without news trains the operator to skip it.

### The session table

When a session finishes, the post shows every session, so the operator sees in
one look who is running, on what and how far. One row per session that is live
or has finished since the last table; in a pool, also one row for every other
window, whatever its state. Take it from the board's `## Sessions`, `## Pool`
and `## Items`, with no peer listing and no question to a worker.

| Column | Shows |
| --- | --- |
| Session | The window and the session id; for a window without a session of this table, its name alone. |
| Topic | The subject in a few plain words, not the label and not issue numbers alone. |
| Model | The model the window reported. |
| Progress | Where it stands, in one short clause: the work in hand, what a waiting session waits for, done, `ready to clear` or free. |

It stands above the task list; with economy on it takes the task list's place
in that turn, save at wrap-up, where the full list stays. The operator's section and the acts block stay as they are. Post
it also when the operator asks for it. No other post carries it.

## Taking over

An epic with a state file is taken over with
[`continue`](continuous.md#starting-with-continue), not with these steps.

A master whose context is spent leaves the board `active`. Take an `active`
epic over only when the operator names it to this session and its master has
stood down. Reload the board, read `## standing` in `.afk/config.md` again as
[standing rulings](planning.md#standing-rulings) says, and set `master` to
this session. A worker reports
to you once the operator agrees to it in that worker's window, so send each
live session the request to put that to the operator there as a
[choice](sessions.md#asking-in-a-workers-window), and bring its row up to date
from the report it then sends. The merge word delegated to the earlier master
is yours only where `## Policy` records the delegation as standing. Otherwise
it is not yours: until the operator restates it to you, every change waits for
the owner. Once it is yours, standing or restated, relay it as an
[approval](sessions.md#relaying-an-approval) to each session that agreed to
report to you. Regenerate the saved starter prompt of every `ready` row, and
tell the operator to discard any copy posted earlier.

## Archiving the board

A board that keeps every row grows with each session, and every reload after a
compaction pays for it. A [continuous](continuous.md#writing-them) master has
no rows here: its files have their own limits. Archive any other board right
after the operator cuts a release of the host project, or sooner once
`board.md` passes about 100 KB, or about 40 KB with economy on, as [economy
mode](../../afk/references/economy.md#master) says:

- **Move** to `archive/board-<YYYY-MM-DD>.md` in the epic directory, adding
  `-2`, `-3` for a second archive that day: every `done` row, every closed
  session, and every decision no live row or standing rule cites. Never delete
  any of it.
- **Keep** the header, `## Policy`, `## Due later`, the live, held and
  `handover` rows, the live sessions, and the decisions a live row or a standing
  rule still cites.
- **Numbering continues.** D and S numbers never restart, so an old reference
  stays unambiguous; a reference to an archived decision names the archive
  file.
- **Tell the operator.** In the next post, say in one line that the lists were
  reset and where the archive file is.

## Ending the epic

The epic is `complete` only when every row is `done` or `handover`, every
session has been told it can close or the operator confirmed its window is
closed, and every check under `## Due later` is verified or handed on.

A check under `## Due later` that falls due while the epic is `active` is
verified then, as [acceptance](acceptance.md) verifies a report; a failure is
a new held row under [handover](handover.md). Nothing wakes this session when a
check falls due, so list each under `## Needs operator` with its date or event,
and once only those keep the epic `active`, ask the operator to wrap up and
hand them on.

A master at its [size](planning.md#intake), or compacted, starts the wrap-up
itself once its last live session closes, and hands the rest to a new master.
A [continuous](continuous.md#at-the-wrap-up) master ends only at the operator's
wrap-up, and leaves its open rows in its state file.

When the operator wraps up with rows short of that:

- A `blocked` or `ready` row never started becomes `handover`; tell the
  operator not to paste its prompt.
- A row whose session is in flight needs the operator's choice, asked once for
  all such rows as a [decision](decisions.md): let the session finish, which
  keeps this epic `active`; or stop it, and hold the item once the session
  reports its checkpoint. A live session never moves to another epic.
- A `lost` row becomes `handover` on the operator's word, its note naming what
  was last known.

Once the last of this master's sessions has closed, run the
[cleanup](#cleanup), then follow [handover](handover.md). Whatever is under
`## Due later` travels in the handover prompt, because nobody else will read
it when it falls due. The final post is the handover prompt, anything still
needing the operator, the final board as a full-list post, a `Backlog` line
as the [handover prompt](handover.md#the-handover-prompt) counts it, and a
`Cleanup` line: what was removed and what was kept, with the reason for each
kept item.
Set `state: complete` in the same write as the last row.

The final post ends with the closing line `<epic-id>: this master is finished.`
and, below it, the close-window block, with nothing after it. Take the block
from `node "<plugin-root>/skills/afk-master/pool.mjs" close-block` and copy its
output verbatim; never write it from memory:

```text
You can close this window now, or type /clear to reuse it.
```

Show the block in this window only here, after the last worker session has
closed and nothing is pending. The plugin's Stop hook asks once for the end
again when a closing message does not end with the block, verbatim, with
nothing after it.

### Cleanup

Once per master, after the last of its sessions has closed and before its
final post, whether the epic is complete or hands rows on. A continuous master
also runs it at each release of the host project, for what no live session
uses. Clean up directly what is clean and pushed or merged; stop and ask where
anything is dirty or unpushed.

1. **Git sync.** Run `git fetch --prune`. Fast-forward the primary checkout's
   default branch only when its tree is clean, nothing in it is unpushed and
   no session still uses it. Never reset, rebase or stash anyone's work: a
   checkout that cannot fast-forward is reported, not forced.
2. **Branches, local and remote.** Delete a branch only when its PR is merged
   or closed, read from the forge because a squash merge leaves the branch
   looking unmerged to git; it carries no commit that is neither on the remote
   nor in the landed change; no worktree has it checked out; and no live
   session or open PR uses it. A remote-tracking ref fetched by hand for a PR
   goes once that PR is merged or closed. Every other branch is kept and
   listed with its reason and its author, so the operator knows whom to ask.
3. **Worktrees.** Run `git worktree prune`. Remove a finished run's worktree
   only when it is clean, with `git worktree remove`, never `rm -rf`.
4. **Test leftovers.** Remove what the project's test runner left, locally or
   on a remote test host — temp directories, locks, pushed refs — matched by
   the prefixes that runner uses, never a broad glob, and only where no
   running process holds it, it is not the current lock holder and it is
   older than the longest live run. Stop stray test processes from this
   master's runs. Keep `verify/`: it is the record.
5. **Pool**, at wrap-up only. Stop the watcher and every scheduled wakeup,
   handle the markers left, then remove `pool/`, so no later clear writes into
   a finished epic. The windows stay the operator's; the handover prompt's
   `Pool` line lists them.
6. **Report** what was removed and what was kept, with the reason for each
   kept item, in the final post's `Cleanup` line and the handover prompt.
