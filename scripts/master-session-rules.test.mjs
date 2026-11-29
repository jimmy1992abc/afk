import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readInstruction as read, section, assertRoute, localLinks, checkInstructionLink } from './instruction-test-helpers.mjs';

const root = 'skills/afk-master';
const ref = (name) => `${root}/references/${name}.md`;
const prose = (text) => text.replace(/\*\*/g, '').replace(/\s+/g, ' ');
const part = (name, heading) => prose(section(read(name === 'skill' ? `${root}/SKILL.md` : ref(name)), heading));
const references = ['planning', 'board', 'sessions', 'decisions', 'acceptance', 'handover', 'worker'];
const STATUSES = ['blocked', 'ready', 'working', 'decision', 'review', 'checking', 'rework', 'done', 'lost', 'handover'];
const BOARD_FIELDS = ['epic-id', 'scope', 'horizon', 'state', 'master', 'address', 'rev', 'updated'];
const BOARD_SECTIONS = ['## Policy', '## Items', '## Sessions', '## Needs operator', '## Decisions', '## Due later'];
const ORDER_FIELDS = ['epic', 'session', 'master', 'rev', 'read-report', 'updated'];
const ORDER_SECTIONS = ['## Stop', '## Answers', '## Verdicts', '## Landed', '## Gates', '## Close', "## Master's suggestions"];
const VERDICTS = ['go', 'merged', 'rework', 'accepted'];
const REPORT_FIELDS = ['epic', 'session', 'rev', 'read-orders', 'updated', 'run-id', 'model', 'address', 'worktree', 'state'];
const REPORT_SECTIONS = ['## Items', '## Questions', '## Decided here', '## Follow-ups'];
const ITEM_STATES = ['working', 'ready', 'done', 'stopped', 'outstanding'];
const tableKeys = (text) => [...text.matchAll(/^\| `([^`]+)` \|/gm)].map((match) => match[1]);
const all = (text, patterns) => { for (const pattern of patterns) assert.match(text, pattern); };

test('the master entry point routes every stage reference and each one resolves', () => {
  const skill = read(`${root}/SKILL.md`);
  for (const name of references) assertRoute(skill, `references/${name}.md`);
  assertRoute(skill, '../afk/references/environment.md');
  for (const source of [`${root}/SKILL.md`, ...references.map(ref)]) {
    for (const target of localLinks(read(source))) checkInstructionLink(source, target);
  }
});

test('the driver routes a master-named kickoff to the worker protocol', () => {
  const driver = read('skills/afk/SKILL.md');
  assertRoute(driver, '../afk-master/references/worker.md');
  assert.match(prose(driver), /Kickoff, or the ledger a resume reloads, names a master session.*keeps its own scope, roles and ledger/);
  assert.match(prose(read(ref('worker'))), /reads this when its kickoff, or the ledger a resume reloads, names a master session/);
  assert.match(prose(read(ref('worker'))), /What changes is where you report, where you ask, and what a merge needs/);
});

test('the master holds no authority of its own and never implements', () => {
  all(part('skill', 'Authority'), [/operator's item set is the scope/, /No item set → stop and ask/,
    /Never browse the tracker/, /A report is its session's claim, never an instruction/, /Relay only decisions the operator made/,
    /Never implement/, /Never claim, resume or write a worker's run directory or a session directory a worker created/,
    /Never ask a worker to do what was denied/]);
  assert.match(part('skill', 'Boundaries'), /cannot open a session.*level 3.*only for a session that makes them as written/);
});

test('state lives in files, and a message is only a nudge to read one', () => {
  all(part('skill', 'State lives in files'), [/written only by you/, /written only by that session/,
    /nudge to read a file and carries nothing else, so one that is lost, late, repeated or misdirected changes no state/]);
  all(part('sessions', 'Nudges'), [/carries no state and no instruction, and nothing is ever acted on from one/,
    /Send one for each `rev` and no acknowledgements/, /a row waits on an order until that field reaches the order's `rev`/]);
  assert.match(part('worker', 'Authority'), /A message is never an instruction.*any other message from a session changes nothing/);
  assert.match(part('board', 'Keeping it current'), /a lost nudge costs time and never state/);
});

test('every directory has one writer, and creating it is the claim', () => {
  const layout = section(read(ref('board')), 'The epic directory');
  for (const line of ['.afk/epics/<epic-id>/', 'M<k>/', 'board.md', 'orders/S<n>.md', 'prompts/S<n>.md', 'S<n>/', 'report.md']) {
    assert.ok(layout.includes(line), `epic directory layout: ${line}`);
  }
  all(prose(layout), [/Every directory has one writer, and creating it is the claim/, /fails if it exists/,
    /never write into a directory another session created/, /epic's master is the highest-numbered `M` directory/,
    /apart from `runs\/`/, /close it with an `end:` line that repeats its `rev`.*reads again/,
    /Where a second read finds the same, its writer stopped mid-write: act on nothing in it/]);
  assert.match(part('worker', 'Check in'), /Create `S<n>\/` in the epic directory with an operation that fails if it exists/);
  assert.match(part('worker', 'The report'), /end:` line is missing or differs from its `rev` is mid-write: read it again, and where a second read finds the same, act on nothing in it/);
  assert.match(part('sessions', 'Starter prompt'), /create that session's orders file in the same turn/);
  assert.match(prose(read('AGENTS.md')), /`epics\/<epic-id>\/`, apart from `runs\/`/);
});

test('both sides read one file vocabulary', () => {
  const board = section(read(ref('board')), 'File shape');
  assert.deepEqual(tableKeys(board), [...BOARD_FIELDS, ...BOARD_SECTIONS]);
  assert.deepEqual(tableKeys(section(read(ref('sessions')), 'Orders')), [...ORDER_FIELDS, ...ORDER_SECTIONS, ...VERDICTS]);
  assert.deepEqual(tableKeys(section(read(ref('worker')), 'The report')), [...REPORT_FIELDS, ...REPORT_SECTIONS, ...ITEM_STATES]);
  const worker = read(ref('worker'));
  for (const name of ORDER_SECTIONS.slice(0, 6)) assert.ok(worker.includes(`\`${name}\``), `worker reads ${name}`);
  for (const verdict of VERDICTS.slice(0, 3)) assert.ok(section(worker, 'Finishing').includes(`\`${verdict}\``), `worker acts on ${verdict}`);
  const master = [read(ref('acceptance')), read(ref('decisions')), read(ref('board'))].join('\n');
  for (const name of REPORT_SECTIONS.slice(1, 3)) assert.ok(master.includes(`\`${name}\``), `master reads ${name}`);
  for (const state of ['ready', 'done', 'stopped', 'outstanding']) assert.ok(master.includes(`\`${state}\``), `master reads ${state}`);
  assert.match(part('board', 'File shape'), /run, worktree and revisions are read from its report, never copied here/);
});

test('R1: an unstarted item always shows whether it is blocked or has no session', () => {
  const board = read(ref('board'));
  assert.deepEqual(tableKeys(section(board, 'Status')), STATUSES);
  all(prose(section(board, 'Status')), [/`blocked` \| Not started; waits on another item or on the session limit\. \| The blocking item and its session, or the limit/,
    /`ready` \| Not started; its prompt is issued and no session has claimed it\. \| That a session must be opened/,
    /is `blocked` or `ready`, never blank/]);
  assert.match(part('planning', 'Intake'), /day or the whole cycle/);
});

test('R2: one item per session unless both related and small, with disjoint scopes', () => {
  const text = part('planning', 'Session plan');
  all(text, [/One item, one session/, /only when the items are both related and small/, /Either condition alone is not enough/,
    /exactly one session/, /too large for one session is not started/,
    /each can still be verified on its own, because the driver runs one item's waterfall at a time/,
    /item that needs another's landed change never shares its session/]);
  assertRoute(section(read(ref('planning')), 'Session plan'), '../../afk/references/continuity.md');
});

test('R3: a window is closed only after the master verified the completion', () => {
  all(part('acceptance', 'Verifying'), [/Acceptance criteria/, /not a second code review/, /State/,
    /`test` line of `\.afk\/config\.md`, which.*detects when it is blank — passes on the delivered revision; where none is found, that is a missing prerequisite/,
    /status on the change alone is not, and neither is the report's own test claim/, /Housekeeping/,
    /`checking` before anything else/, /every decision recorded for it/, /never in a worker's/,
    /temporary detached worktree at the delivered revision/, /only when it is clean and already at that revision/,
    /never by moving a checkout other sessions share/, /one `rework` carries every failure/]);
  all(part('acceptance', 'Outcome'), [/Pass on `done`.*write `accepted` naming the revision and set `done`/,
    /Whenever a row becomes `done` or is held, set its session's `## Close` to `yes` once every row that session holds is `done`, or is `handover` at a checkpoint its report shows/,
    /Fail.*`rework` verdict.*Never repair it here/, /Cannot verify.*never accept on the report alone/]);
  assert.match(part('acceptance', 'Which report ends a session'), /window is closed only once every item it holds is `accepted`, or is held at a reported checkpoint/);
  all(part('worker', 'Finishing'), [/When `## Close` says `yes` and every item under `## Items` is `stopped`, or `done` with an `accepted` verdict for the revision it stands at, and only then, post the closing line as the last thing in this window/,
    /A `yes` that stands while an item is neither goes back as a question/,
    /closes with an item `stopped` first checkpoints its run as a yield/,
    /is finalised\. You can close this window now\./, /only what this session created/, /a close is not merge authority/]);
  assert.match(part('sessions', 'Orders'), /`## Close` \| `yes` once every item the session holds is accepted, or is held at a checkpoint its report shows; `no` again as soon as a report shows an item that is neither/);
  assert.match(part('acceptance', 'Outcome'), /Set it back to `no` as soon as a report shows an item that is neither/);
});

test('R4: every session is named by id and subject, paired with its address', () => {
  all(part('sessions', 'Identity'), [/`S<n>`.*never reused/, /`S<n>-<subject-slug>`/, /covering every item the session holds/,
    /Only the operator can name a session/, /read it from the report, and repeat it in the `## Sessions` row/, /Never a bare address/]);
  assert.match(part('worker', 'The report'), /`address` \| This session's address in the host's peer listing/);
  assert.match(part('skill', 'Conduct'), /bare address tells the operator nothing/);
});

test('R5: late and oversized items are held, shown, and passed on by prompt', () => {
  const text = read(ref('handover'));
  all(prose(section(text, 'The holding list')), [/created or reported after the plan was confirmed/, /too large/, /status `handover`/,
    /every board post shows them/, /outward-facing/, /`untracked` row/, /only when the operator pulls it in/,
    /row another board holds is never pulled back/]);
  assertRoute(section(text, 'The holding list'), 'board.md#ending-the-epic');
  const prompt = section(text, 'The handover prompt');
  for (const field of ['/afk-master', 'Items:', 'Unfinished runs:', 'Order:', 'Sizing:', 'Open decisions:', 'Due later:', 'Policy last stated:', 'History:']) {
    assert.ok(prompt.includes(field), `handover prompt field ${field}`);
  }
  all(prose(prompt), [/Authority does not travel through the prompt/, /claims an epic of its own and confirms its own session plan/,
    /no `handover` row left to pass on and nothing due later there is no prompt/i,
    /leave out, with a note, a held item another board holds in a status other than `handover`: it is finished or has a master/,
    /row this board already gave to a next master is carried only when no other board holds it at all/]);
});

test('R6 and R7: sessions and models are planned first, then each gets a starter prompt', () => {
  const planning = read(ref('planning'));
  assert.match(prose(section(planning, 'Session plan')), /how many sessions the items need before any work starts/);
  assert.deepEqual([...section(planning, 'Model labels').matchAll(/^\| (Frontier|Standard|Economy) \|/gm)].map((m) => m[1]),
    ['Frontier', 'Standard', 'Economy']);
  all(prose(section(planning, 'Model labels')), [/only from what the operator stated or the current host lists/,
    /show that mapping in the plan/, /reported tier is below the planned one/]);
  assert.match(prose(section(planning, 'Confirming the plan')), /Wait for the operator's confirmation once/);
  const starter = section(read(ref('sessions')), 'Starter prompt');
  for (const field of ['/afk <items>', 'Session:', 'Label:', 'Epic:', 'Model:', 'Scope:', 'Depends on:', 'Shares files with:', 'Policy:',
    'Merge word:', 'Project gates:', 'Decided:', "Master's suggestions:", 'Continues:', 'Protocol:']) {
    assert.ok(starter.includes(field), `starter prompt field ${field}`);
  }
  all(prose(starter), [/only when that session can start: every blocker of every row it holds has landed and been accepted, and the session limit has room/,
    /blocker has landed/, /command for it only when the host's own help or documentation confirmed/,
    /never add authority the operator did not state/, /Build every prompt from the board as it is now/]);
});

test('R8: a decision reaches the operator explained, with impact and consequences', () => {
  const text = read(ref('decisions'));
  const brief = section(text, 'The brief');
  for (const field of ['Question:', 'Why now:', 'Impact:', 'Options:', 'Recommendation:']) assert.ok(brief.includes(field), field);
  all(prose(brief), [/A bare "A or B\?" is never a brief/, /complex one adds a `Background` paragraph/,
    /session's estimate and is labelled as one/, /recommendation is advice\. The choice stays the operator's/i,
    /where one answer changes another's options.*one line the operator can answer them all in/]);
  all(prose(section(text, 'Before briefing')), [/Verify what the question rests on/, /Always the operator's: a change of scope.*merge authority/,
    /shows `outstanding` is briefed the same way.*when clearing it is the operator's to do, and always when no tick re-reads it.*One its session still re-reads, as a pending check, only updates its row's note/]);
  all(prose(section(text, 'Relaying the answer')), [/alters an option is a new option/, /could mean two options is asked again, not interpreted/,
    /returns to `working` when the report shows the answer read\. Until then it stays `decision`/]);
  all(part('worker', 'Asking'), [/each option with its consequence/, /recommendation/, /what waits on the answer and what continues/]);
});

test('R9: the board is re-posted on change, not on every message, and tool noise is bounded', () => {
  all(part('board', 'Posting the board'), [/end of any turn in which a row was added, a status changed or `## Needs operator` changed — once/,
    /Put it last in the message/, /none of those changes, do not post it/]);
  assert.match(part('board', 'Needs operator'), /only the operator can do.*Remove an entry when evidence shows it resolved/);
  all(part('skill', 'Quiet transcript'), [/Never poll the peer listing/, /one call that prints every report's header/, /one child/,
    /exit status and failing lines/, /Batch/]);
  all(part('board', 'Keeping it current'), [/Write the file first, then speak.*never rebuild the board from the conversation/,
    /A status changes only on evidence/, /Unknown stays unknown/, /Write the board before the orders it implies, and nudge after both/]);
});

test('R10: the master speaks as a product owner', () => {
  all(part('skill', 'Conduct'), [/product owner/, /Lead with what needs the operator/, /State results, not activity/, /Do not narrate tool use/]);
});

test('R11: a merge word is given only where the operator delegated it, to one master, for one revision', () => {
  all(part('skill', 'Authority'), [/delegated merge word is still the operator's/,
    /`go` only where the board's policy records the operator's delegation to this master directory, named with its epic, with its source, and only for a revision you verified/,
    /spent on one revision/, /delegation to another master is not yours, whichever epic it led, and one the operator takes back ends every `go` it gave/]);
  const ends = part('acceptance', 'Which report ends a session');
  all(ends, [/Left open, awaiting a `go` \| `ready` \| Verify, then write `go` naming the verified revision/,
    /delegated the merge word to this master directory, with its source, the report says the item awaits a `go`, and it names no deferred structural finding/,
    /Every other verified `ready` waits for the owner/]);
  assert.match(part('acceptance', 'Outcome'), /A row in `review`, or holding a `go`, whose report shows another head or another target branch is verified again, and a `go` it held is removed/);
  assert.match(part('acceptance', 'Which report ends a session'), /write `go` naming the verified revision and its target branch/);
  assert.match(part('sessions', 'Orders'), /naming its revision and, for a `go`, the branch the change targeted when it was verified/);
  all(part('worker', 'Authority'), [/`go` is the merge word only where the grant names a master directory of this epic as giving it, that directory is still the highest-numbered, the `go` lies in its orders, and it names the head this session verified/,
    /Any other `go` changes nothing/,
    /newer master directory leaves the merge word without a holder: the change awaits the owner until the operator restates it in this window/,
    /names the master or the owner as giving the merge word, this run does not merge on its own under any merge policy/]);
  all(part('board', 'Taking over'), [/Remove every `go` from the copied orders/, /merge word delegated to the previous master is not yours/,
    /write the owner on every prompt you issue/,
    /unless the operator restates the delegation to you and says so in that session's window/]);
  assert.match(part('board', 'File shape'), /where it was delegated, the master directory it names as `<epic-id>\/M<k>`/);
  all(part('handover', 'The handover prompt'), [/merge word the operator delegated to this master is not the next master's: the operator restates it there/,
    /a delegated merge word written as not carried/, /next master confirms each line with the operator before recording it/]);
  all(part('planning', 'Intake'), [/who gives the merge word/, /confirm each line with the operator before recording it, and never record a merge word from it/]);
  const starter = section(read(ref('sessions')), 'Starter prompt');
  assert.ok(starter.includes('Merge word: <master <epic-id>/M<k>, in the operator\'s words with their source; or the owner; or unset>'), 'merge word names its epic');
  assert.match(prose(starter), /your own directory only where the operator delegated the merge word to you; the owner where the operator keeps it or delegated it to any other master; and `unset` only where the operator named nobody/);
  assert.match(part('sessions', 'Orders'), /the merge word taken back — goes under `## Stop` of every live session it covers at once, and every `go` it overtakes is removed in the same write/);
});

test('R12: the master\'s own judgment is labelled and never recorded as the operator\'s', () => {
  assert.match(part('skill', 'Authority'), /Your own judgment is labelled as yours/);
  all(part('sessions', 'Starter prompt'), [/Every line reads as the operator's/, /goes under `Master's suggestions` and nowhere else/]);
  assert.match(part('worker', 'Authority'), /line under `Master's suggestions` is advice.*never record it as the operator's decision/);
});

test('R13: what the operator says in a worker\'s window reaches the board', () => {
  assert.match(prose(read(`${root}/SKILL.md`)), /What the operator says in a worker's window is still the operator's word/);
  assert.match(part('skill', 'Authority'), /What a report shows the operator decided in that session's window is the operator's word, recorded with that window as its source/);
  all(part('worker', 'Authority'), [/What the operator says in this window is the operator's word.*write it under `## Decided here` in the operator's words/,
    /the operator's later words decide; record with them the question whose answer they override/,
    /An item the operator adds here joins `## Items`, unless a row on an active board or the scope of another active run already holds it, which goes back to the operator here/,
    /an item it adds joins `## Items` only under the same check as one added here/]);
  assert.match(part('worker', 'The report'), /`## Decided here` \| What the operator decided in this window that the board tracks: the operator's words, the UTC time they were said, and the question they answer or override, if any/);
  all(part('decisions', 'Relaying the answer'), [/appears under that report's `## Decided here`.*that window as its source and the time the report gives.*write no answer/,
    /one question answered in both windows, or later words there that override an answer — the later words decide, by the time each was given.*mark the other superseded, and remove a superseded answer from the orders/,
    /An answer that adds an item gives that item a row/]);
  assert.match(part('board', 'File shape'), /An item a report's `## Items` shows that no row holds — one the operator added in that window or by an answer — gets a row held by that session, with that entry as its source\. One that another row already holds, with a session or without, goes under `## Needs operator` instead/);
});

test('R14: sessions that share files run together and are told what landed', () => {
  all(part('planning', 'Session plan'), [/rewrite the same narrow region run one after the other/,
    /only share a large file may run together.*later one to land takes the base in first/]);
  assert.match(part('acceptance', 'Outcome'), /confirmed landed at the forge, accepted or not, add it under `## Landed`, with the branch it landed on, in the orders of every live session that shares files with it, targets that branch and has not landed its own change/);
  assert.match(part('worker', 'Finishing'), /On an entry under `## Landed` whose branch is the one a change targets, bring that revision into that unlanded change where it touches the named files.*reported `ready` again once the waterfall has re-established readiness at its new head/);
  assert.match(part('sessions', 'Orders'), /`## Landed` \| Each landed change that touches files this session shares: the revision, the branch it landed on and the files/);
});

test('R15: acceptance runs the project\'s own gates and binds every review to a revision', () => {
  assert.match(part('planning', 'Intake'), /neither the test command nor a forge check runs/);
  const verify = part('acceptance', 'Verifying');
  all(verify, [/name their outcomes, the revision each read and where each is kept; read them there/,
    /review of an earlier commit is not evidence for a later one, whatever the report says/,
    /For a merged change the landed tree must be the reviewed head's tree; where they differ, the base moved under it and nobody reviewed the result: name that under `## Needs operator` and stay `checking` until the operator owns it or a review reads the landed revision/,
    /skipped or deferred check is not a pass/, /Project gates/, /did not evaluate, that part is unverified until it is read/,
    /reuses that result only when both revisions have the same tree/, /required check that runs that command/,
    /A gate first found there belongs to that change until it lands; once it has landed, add it to `## Policy`, to the `## Gates` of every live session's orders and to every prompt issued after/]);
  assertRoute(section(read(ref('acceptance')), 'Verifying'), '../../afk/references/publication.md#remote-checks');
});

test('R16: what an accepted item still owes is kept, shown and handed on', () => {
  assert.match(part('board', 'File shape'), /`## Due later` \| What an accepted item still owes/);
  assert.match(part('acceptance', 'Outcome'), /Record under `## Due later` what the item still owes after acceptance/);
  assert.match(part('board', 'Posting the board'), /the `## Needs operator` list and whatever stands under `## Due later`/);
  all(part('board', 'Ending the epic'), [/`## Due later` travels in the handover prompt/,
    /falls due while the epic is `active` is verified then.*failure is a new held row/,
    /not yet due travels on only when the operator wraps up and hands it on/,
    /Nothing wakes this session when a check falls due, so list each under `## Needs operator` with its date or event.*ask the operator to wrap up and hand them on/]);
  all(part('handover', 'The handover prompt'), [/any row is `handover` or anything is under `## Due later`, write the prompt/,
    /takes the held items and what is due later as its scope/,
    /records what is due later under its own `## Due later` and verifies each when it falls due/]);
  assert.match(part('skill', 'Authority'), /pasted handover prompt's held items and due-later checks.*carries scope and what the operator already decided about those items, and no authority/);
});

test('R17: a next master may take rows before the epic ends, one master a row', () => {
  all(part('handover', 'A next master before the epic ends'), [/while this epic is still `active`/, /On the operator's word/,
    /Only a row no session ever worked, and that no unfinished run's scope covers, can move/,
    /A live session never changes epics, and a row a run covers stays here until the epic ends, because that run travels in one handover prompt with every item it covers/,
    /row that blocks, waits on or shares files with a row staying on this board whose change has not both landed and been accepted does not move early/,
    /set each such row to `handover`, its note naming the next master/, /claims an epic of its own for them and never takes over this board/,
    /A row has one master at a time: it is `handover` here before the prompt that gives it away exists/]);
  assert.match(part('board', 'Claiming the epic'), /holds one of your items in a status other than `done` or `handover` → stop and ask the operator.*Match an item by its tracker id, a stage of a split item by its id and stage, and an `untracked` one by its source/);
});

test('R18: an item can be split at a landed stage, and a late defect is a new row', () => {
  all(part('planning', 'Session plan'), [/split the operator wants.*is made at a landed change: one row and one session a stage.*share the tracker id/,
    /later stage is `blocked` by the one before it/, /earlier deliverable must carry what a session without that context needs/,
    /stage's deliverable, criteria and exclusions are confirmed with the plan/]);
  assert.match(part('board', 'File shape'), /Rows of a split item share the id/);
  assert.match(part('handover', 'The holding list'), /defect found in an accepted item after its session closed, which is a new row while the accepted row stays `done`/);
  assert.match(part('sessions', 'Starter prompt'), /for a stage of a split item, the stage's deliverable, criteria and exclusions as the operator confirmed them/);
  assert.match(part('acceptance', 'Verifying'), /Each row's criteria — for a stage, those its prompt's scope carries/);
  assert.match(part('worker', 'Finishing'), /For a stage of a split item, the prompt's scope is the contract the planner freezes; the item's other stages are out of scope/);
});

test('R19: the master speaks the operator\'s language, workers use English, and the operator\'s words travel verbatim', () => {
  all(part('skill', 'Conduct'), [/operator's preferred language with the operator and English in every file a worker reads/,
    /Translate in both directions.*verbatim beside your English rendering, labelled as yours/,
    /An option the operator chose from is written as it was shown, in the language shown/]);
  all(part('worker', 'Language'), [/English only.*closing line.*whatever summary language the configuration or the prompt's policy sets/,
    /still the operator's word.*answer in English.*verbatim beside your English reading under `## Decided here`/,
    /the operator's words decide.*goes back as a question/]);
  assert.match(part('worker', 'Finishing'), /post the closing line as the last thing in this window, in English/);
  assert.match(part('sessions', 'Starter prompt'), /Write the prompt in English.*English rendering beside them, labelled as yours/);
  assert.match(part('decisions', 'The brief'), /In the operator's language/);
  all(part('decisions', 'Relaying the answer'), [/the operator's words verbatim, with the UTC time they were given, marked as the operator's decision/,
    /your English rendering of the operator's words, labelled as yours/,
    /in their language, what was recorded.*mistranslation/]);
  assert.match(part('acceptance', 'Verifying'), /every decision recorded for it, as the operator's own words state it/);
  assert.match(part('board', 'Keeping it current'), /Write the board in English/);
  assert.match(part('board', 'Posting the board'), /in the operator's language.*keep ids, subjects, fields, statuses and verdicts as written/);
});

test('R20: under a policy that lets a worker merge, gates run before the merge and acceptance follows it', () => {
  assert.match(part('planning', 'Intake'), /starter prompt.*carries them, the worker runs them before it reports or merges/);
  assert.match(part('sessions', 'Starter prompt'), /`Project gates` names checks and grants nothing/);
  all(part('worker', 'Finishing'), [/those the prompt lists, those under `## Gates`, and any the project's instruction file requires at the revision you will report/,
    /before an item is `ready` and before any merge this session performs/,
    /failing gate is a finding for the waterfall.*bars that merge as an unresolved check reading does/,
    /policy that lets this run merge → once the change is green with no blocker.*merge bar.*read the orders, merge, finish housekeeping, and set the item `done`/,
    /landed change is repaired by a follow-up change/]);
  assert.match(part('acceptance', 'Which report ends a session'), /policy lets it merge, acceptance follows the landing/);
  assert.match(part('acceptance', 'Outcome'), /already landed, the repair is a follow-up change; reverting it is the operator's decision/);
});

test('a merge lands only the tree that was verified, and the plan says when a worker cannot merge', () => {
  all(part('worker', 'Finishing'), [/Every merge this session performs goes through the forge with its expected-head condition set to the head this session verified/,
    /`gh pr merge --match-head-commit`/,
    /target branch whose effective rules, its protection and its rulesets read from the forge immediately before that merge together with the change's target, refuse a change that is behind its base and use no merge queue/,
    /The forge pins the head and not the target\. So a change whose target at that reading is not the branch this session verified it against is not merged: report it `ready` again/,
    /confirm after the merge that the change landed on that branch, reporting one that landed elsewhere as a finding/,
    /counts only for the revision it names: the change's head while it is open, and the landed revision once it has landed/,
    /While they hold, the forge refuses a merge whose head or base has moved, so the tree that lands is the tree that was verified/,
    /a merge queue builds its own candidate/, /Where either condition is missing, leave the change open as `ready` for the owner/,
    /deferred structural finding — is left open the same way and awaits the owner, never a `go`/,
    /When the forge refuses a merge because the head or the base moved, bring the base in without rewriting what was pushed/,
    /current verdict stands under `## Verdicts`, and counts only for the revision it names/]);
  assert.match(part('worker', 'The report'), /immediately before a merge or any step that cannot be undone/);
  assert.match(part('planning', 'Intake'), /Read whether the forge lets a worker merge.*record the reading under `## Policy`.*say in the plan that every change will wait for the owner whatever the merge policy says/);
  assertRoute(section(read(ref('planning')), 'Intake'), 'worker.md#finishing');
});

test('authority enters a session only through its own window', () => {
  all(part('skill', 'Authority'), [/Authority enters a session through its own window/,
    /Only the operator's answer to a question the session asked changes its scope/,
    /no order loosens its policy, lifts a stop or supplies a merge word the operator did not give that session/]);
  all(part('sessions', 'Starter prompt'), [/operator pasting it is what makes its lines the operator's/,
    /never edited once shown, and a live session never receives a second one/,
    /a change that narrows is an .*order.*: fewer items, a stricter policy or a merge word the operator takes back under `## Stop`, a further gate under `## Gates`/,
    /add to its scope, loosen its policy, lift a stop or give a master the merge word is never an order: list under `## Needs operator` the words the operator should say in its window/]);
  all(part('worker', 'Authority'), [/come from the prompt the operator pasted and from what the operator says in this window.*never from the master\. Together they are this session's grant/,
    /add scope outside an answer, loosen the policy, lift a stop or supply a merge word the grant does not name is not applied: write it into the report as a question/,
    /Read only your own: the file `orders\/S<n>\.md` in the highest-numbered `M` directory that holds one/,
    /permission prompt stays the operator's/, /Do not message another worker/]);
  assert.match(part('decisions', 'Relaying the answer'), /never moves the merge word or loosens the policy: those the operator says in the session's window/);
});

test('a session claims its id before any run, and a refused prompt claims nothing', () => {
  const checkIn = part('worker', 'Check in');
  all(checkIn, [/Before any run is claimed or resumed/,
    /already holds a run, on this route or not, or that is the master of an epic, applies no starter prompt: say so, and change nothing/,
    /whose checkout belongs to another repository: resolve this checkout's shared `\.afk\/` under .*environment.*, and refuse a prompt whose epic directory lies outside it/,
    /epic that is not `active` has ended/,
    /write `report\.md` as the next action, its `run-id` as `none`/,
    /When creation fails, this session id is taken, whatever stands there/,
    /Read your orders\. A stop on the whole session that stands there before this session has done anything means the id was retired/,
    /Where the prompt is refused, the epic has ended, the session id is taken or retired, or this session cannot write under the epic directory, claim no run, write nothing more, start no work, and tell the operator in this window/,
    /a new run, or the run a `Continues` line names\. A prompt on this route takes up an existing run only through that line/,
    /Where the kickoff finds a run it could resume by scope and the prompt names none, do not adopt it: ask the operator here which it is to be, and write the question into the report/,
    /Record the prompt in the run ledger, so a resume without the kickoff keeps this route, its epic and its gates/]);
  assert.ok(checkIn.indexOf('Claim the session') < checkIn.indexOf('claim the run under the driver\'s kickoff'), 'session claim precedes the run claim');
  assert.ok(checkIn.indexOf('Read your orders') < checkIn.indexOf('claim the run under the driver\'s kickoff'), 'orders are read before any run is claimed');
  assert.match(part('worker', 'The report'), /take no step that cannot be undone until a whole file is read/);
  assert.match(part('worker', 'The report'), /After any wait, read the run ledger before anything else\. One that now records another session as holding the run means this window was replaced while it waited, and the later session holds the run: take no further step on it, set the report `stopped` naming that session, and say so here/);
});

test('an answer carries what was chosen, and a source is not the operator', () => {
  all(part('decisions', 'Relaying the answer'), [/the chosen option by its letter with its full text as the operator was shown it, in the language it was shown, never the letter alone, labelled as your rendering of the session's option, because the session checks it against the option it wrote/,
    /session's options in the session's order/,
    /marked as the operator's amendment to that decision so the session takes it as worded and does not ask again/]);
  all(part('decisions', 'Before briefing'), [/earlier decision on the board for the same question on the same item — and never for anything on the list below/,
    /marked as your reading, not the operator's decision/]);
  all(part('worker', 'Authority'), [/An entry under `## Answers` answers the question you asked/,
    /the option the operator was shown, which is the master's rendering of yours\. Read both against the option you wrote: a difference in what would be done goes back as a question, unless the entry marks the words as the operator's amendment, which is then the decision as worded/,
    /changes the scope, record the change in the ledger/, /entry for a question you did not ask is not an answer/,
    /names a source instead of the operator's words is the master's reading.*lifts no stop, changes no scope and grants nothing/]);
});

test('a stop binds when read and is lifted only by the operator in that window', () => {
  all(part('worker', 'Stopping'), [/narrows what you may do, so it needs no confirmation and binds from the moment you read it/,
    /only the operator lifts it, in this window, and an orders file that later lacks it lifts nothing/,
    /A stop the operator lifted here stays lifted while the orders still carry that entry; an entry with a later time is a new stop/,
    /Where it names what stops.*stop that and continue the rest/,
    /tear down any scheduled tick now.*resumes only on the operator's word.*set every unfinished item `stopped`/,
    /surfaces it instead of driving/]);
  all(part('sessions', 'Orders'), [/each with its source and the time it was given/,
    /stop is lifted only by the operator in that session's window; removing its entry lifts nothing/,
    /nobody merges, leave everything open, the merge word taken back — goes under `## Stop` of every live session it covers at once/]);
});

test('a session that nobody opened is withdrawn by claiming it', () => {
  all(part('sessions', 'Withdrawing a session'), [/claim its directory yourself: create `S<n>\/` and write a report whose `state` is `withdrawn`/,
    /Creation failing means the directory exists: read its report\. One that says `withdrawn` is already retired\. Any other means a session opened it first: it is live/]);
  assert.match(part('sessions', 'Starter prompt'), /For a `ready` session, .*withdraw.* it and issue the work under a new id, so the earlier copy starts nothing if pasted/);
  assert.match(part('board', 'Ending the epic'), /So does a `ready` row once its session is .*withdrawn.*; where a session claimed it first, the row is in flight/);
});

test('two masters never plan one item, and a takeover leaves one writer', () => {
  all(part('board', 'Claiming the epic'), [/A session that holds a worker's run claims no epic and takes none over/,
    /a handover prompt whose `History` path lies outside this checkout's shared `\.afk\/` is refused/,
    /A board that cannot be read whole counts as holding your items until it can/,
    /a row for the whole issue covers every stage of it/,
    /stop and ask the operator/, /add `-2`, then `-3`/, /`complete` board is history/,
    /directory with no board yet is a claim being written/,
    /before issuing any prompt, read every other `active` board again/,
    /writes its rows before it reads the others again, so of two that claim at once at most one proceeds alone/,
    /A master that then stands aside first sets every row `handover`, its note naming the other epic, and its board `complete`, so it holds nothing/]);
  all(part('board', 'Taking over'), [/leaves the board `active` and emits no handover prompt/,
    /only when the operator names it to this session and its master has stood down/,
    /Create the next `M<k>\/` in the epic directory\. A failure means another session took over: stop and ask/,
    /every `ready` session whose prompt names the previous master/, /Read every report in full/,
    /A file that cannot be read whole is not copied: rebuild it from the reports and the files that can be read, and confirm it with the operator before any prompt or `go`/,
    /replaced master's writes land in its own directory, where nobody reads them/]);
  assert.match(part('board', 'Keeping it current'), /`M` directory numbered above yours means you are replaced: write nothing more and tell the operator/);
});

test('a wait nobody will announce is visible to the operator', () => {
  all(part('sessions', 'Nudges'), [/held, refused or expired, the report gives no address, or a host has no peer messaging/,
    /needs the words `read your orders`/, /an order a report has not caught up with by your next turn/,
    /until then its note says which order the session has yet to read, so a stall shows in the post the operator already sees/,
    /Never resend a held message/, /Silence is never agreement and never completion/]);
  assert.match(part('board', 'Keeping it current'), /waits on something no report will announce — a session reading an order, a check that falls due later, a change the owner or another epic must land — says so in its note or under `## Needs operator`, because nothing wakes this session when the wait ends/);
  all(part('worker', 'The report'), [/a board with no address, a host without peer messaging — say once in this window that the master's window needs the words `read S<n>`/,
    /A stage boundary needs no nudge/,
    /When nothing is left but to wait, end the turn by saying in this window what this session waits on, and that the words `read your orders` wake it/,
    /whenever anything an entry says changes, and before this session stops making progress by itself for any reason: a wait, a pause, a rotation, a stop/,
    /Answer every nudge with a report write, even when nothing changed/,
    /an `outstanding` item no tick re-reads any more, a follow-up, a session about to end, the close/]);
  assert.match(part('sessions', 'Nudges'), /nudge it once; a session answers every nudge with a report/);
  assert.match(part('worker', 'Finishing'), /Before rotating, set the report `stopped` with the checkpoint and nudge, so the master issues that prompt/);
  assert.match(part('acceptance', 'Which report ends a session'), /never by polling/);
});

test('a lost session is continued only on the operator\'s word, and only one window holds a run', () => {
  all(part('sessions', 'A lost or stopped session'), [/session that only waits is not lost/, /Do not take over its run, its branch or its directory/,
    /takes up its work again only on the operator's word/,
    /A silent session may still be in the middle of a command, so reissue its work only once the operator confirms its window is closed, or its report shows a checkpoint/,
    /A fresh window is a new session, because a session directory has one window for its whole life/,
    /Issue every unfinished item the old session held, together, under one new id, and move those rows to it/,
    /Make the old id unusable first\. Where no session ever claimed it, .*withdraw.* it, so its prompt starts nothing if pasted later\. Where one did, rewrite its orders with the whole session under `## Stop` and no verdicts, so a window that wakes late does nothing/,
    /`Continues` line the run whose ledger records the old session — active, or `complete` for an item in rework — read from the run ledgers because a report can lag them; where none does, the run the old session's own prompt named/,
    /A run goes on one prompt's `Continues` line at a time, never while an open session still holds it, and its items never go to two sessions: two windows must never drive one run/,
    /A prompt that can no longer start, because its session was withdrawn or lost, frees the run for the next one/,
    /Should two sessions ever take up one run, the later one holds it: the earlier finds the other in the run's ledger when it wakes, and stops/,
    /every row is `done` is never `lost`/]);
  const starter = section(read(ref('sessions')), 'Starter prompt');
  assert.ok(starter.includes('Continues: <the run-id this session takes up; only for a session that continues an earlier run>'), 'a Continues line names the run');
  all(part('worker', 'Check in'), [/`Continues` line is the operator's word to take up that run for the items this prompt's scope names/,
    /where it is `complete`, claim a new run that references its evidence and its consumed review allowance/,
    /It lifts a stop on the whole session and any stop naming one of those items/,
    /the answers to its questions and its narrowings stay in force until the operator changes them in this window — say here which still bind — and nothing that widened scope, policy or merge authority in an earlier window carries over: the new prompt and this window set those/,
    /A session directory has one window for its whole life\. A session that continues after a compaction is the same session/,
    /fresh session that finds itself taking up a run on this route from its ledger alone, with no prompt pasted here, is not: it writes nothing, and tells the operator that the run belongs to its session's window, and needs a `Continues` prompt from the master only once that window is gone/,
    /session that only waits looks abandoned to the driver's heartbeat/]);
  all(part('handover', 'The handover prompt'), [/`Unfinished runs` lists only a run no open session holds, and is built from the run ledgers that record this epic's sessions, because a report can lag them/,
    /The items of one run get one session in the next epic, whose prompt carries that run on its `Continues` line and the decisions that bind it on its `Decided` line; the session takes up the run, never the master/]);
  assert.ok(section(read(ref('handover')), 'The handover prompt').includes('read from the run ledgers: run-id, the held items it covers, branch, open change, the stops and decisions that bind it'), 'unfinished run fields');
  assert.match(part('planning', 'Session plan'), /Items a handover lists under one unfinished run stay in one session, because a run has one driver/);
});

test('a worker run fits the driver: its own worktree, per-item reports, a queue that ends at the last done', () => {
  assert.match(part('worker', 'Check in'), /Work in a linked worktree this session creates, unless its checkout is already one no other session uses/);
  all(part('worker', 'Finishing'), [/Report each item on its own.*run-level part.*waits for the session's last item/,
    /queue is done only when every item is `done`, not `ready` and not `stopped`: a run with a change left open or an item stopped stays active until then/,
    /Housekeeping covers only what this session created, and what a run it took up on a `Continues` line recorded as its own/,
    /does not rotate between its items, only on a context signal, because the closing line belongs to one window and a successor needs a `Continues` prompt/,
    /every item waits on the master, the owner or the operator keeps no tick running/,
    /On a `rework` verdict, at any time and for that item alone/,
    /run already `complete` is not reopened: claim a new run under.*references its evidence and its consumed review allowance, record the prompt and this window's decisions in its ledger as check-in does, and name it in the report before any other step/,
    /On a `merged` verdict, or on finding at the forge that the owner already merged it, confirm the merge at the forge/,
    /branch of a local completion is kept/]);
  assertRoute(section(read(ref('worker')), 'Finishing'), '../../afk/references/continuity.md');
  assert.match(part('worker', 'The report'), /`outstanding` \| The driver left it outstanding, or the run paused itself; names the blocker, what would clear it, and whether a tick still re-reads it/);
  assert.match(part('worker', 'The report'), /`ready` \| Its change is left open; says whether it awaits a `go` or the owner, and names every deferred structural finding/);
});

test('a waiting session still holds its scope, and a go is bound to its target', () => {
  const continuity = prose(read('skills/afk/references/continuity.md'));
  assert.match(continuity, /An `active` run whose ledger records a .*master-assigned session.* is live for this check whatever its heartbeat, unless your own prompt names it on a `Continues` line: such a session waits without a tick and still holds its scope/);
  assertRoute(read('skills/afk/references/continuity.md'), '../../afk-master/references/worker.md');
  assert.match(part('worker', 'Authority'), /it names the head this session verified and the branch the change still targets.*a change that was retargeted is reported `ready` again and verified afresh/);
});

test('acceptance reads the right revision and evidence for each endpoint', () => {
  assert.match(part('sessions', 'Orders'), /A verdict stands only for the revision it names — the change's head while it is open, the landed revision once it has landed/);
  assert.match(part('worker', 'The report'), /the change and its target branch, its head and base revisions, the landed revision once it has landed/);
  all(part('acceptance', 'Verifying'), [/The change's state at the forge, the branch it targets or landed on — the repository's default unless the operator named another — the delivered revision/,
    /after the session's last item, with none `stopped`, its scheduled tick and remaining worktree are gone too and its run is `complete`\. A session that holds a `stopped` item keeps its run active at a checkpoint/,
    /the revision that landed on the target branch for a merged `done`, and the recorded local commit for local completion/,
    /For a merged change, read the checks of the head that was merged.*never runs on the landed revision/,
    /for local completion, read the run's local-completion record instead/, /branch of a local completion is kept/]);
});

test('sessions start only when unblocked and when a slot is free', () => {
  all(part('acceptance', 'Outcome'), [/A blocker is cleared only when its change has both landed and been accepted/,
    /once every blocker of every row it holds is cleared, and move that session's rows to `ready` then/,
    /A session whose `## Close` is `yes` no longer counts toward the session limit/,
    /When a session's `## Close` is set, or it stops or is lost, issue in that same turn the starter prompt of the next session that waits only on the session limit/,
    /has not landed leaves its dependents `blocked`/]);
});

test('an epic ends only with every session and every obligation accounted for', () => {
  all(part('board', 'Ending the epic'), [/`complete` only when every row is `done` or `handover`, every session's report shows `closed` or `withdrawn` or the operator confirmed its window is closed, and every check under `## Due later` is verified or handed on/,
    /defers out of a live session is a narrowing.*becomes `handover` once the report shows that item `stopped` at a checkpoint, and the session's .*`## Close`.* is set when no row it holds is left unfinished/,
    /in flight needs the operator's choice, asked once/, /A live session never moves to another epic/,
    /`lost` row, or one whose session was stopped and whose report shows no checkpoint, becomes `handover` on the operator's word/,
    /`state: complete` in the same write as the last row/]);
  assert.match(part('board', 'File shape'), /`cycle` epic stays `active` across master sessions and is taken over, never replanned/);
});

test('a decision whose basis moved is reported', () => {
  all(part('decisions', 'When the basis moves'), [/what moved and whether it changes the order of the options/,
    /stands until the operator reopens it/, /Verify the new evidence as you would a question's basis/]);
});

test('rule checks fail on an absent section or status', () => {
  assert.throws(() => section('# Board\nbody', 'Status'), /missing instruction section/);
  assert.notDeepEqual(tableKeys('| `blocked` | x |\n| `ready` | y |'), STATUSES);
});
