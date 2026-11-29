import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readInstruction as read, section, assertRoute, localLinks, checkInstructionLink } from './instruction-test-helpers.mjs';

const root = 'skills/afk-master';
const ref = (name) => `${root}/references/${name}.md`;
const prose = (text) => text.replace(/\s+/g, ' ');
const references = ['planning', 'board', 'sessions', 'decisions', 'acceptance', 'handover', 'worker'];
const STATUSES = ['blocked', 'ready', 'working', 'decision', 'review', 'checking', 'rework', 'done', 'lost', 'handover'];
const MASTER_KINDS = ['ANSWER', 'GO', 'MERGED', 'LANDED', 'REWORK', 'RELEASE', 'STOP', 'STATUS'];
const WORKER_KINDS = ['CHECK-IN', 'PROGRESS', 'QUESTION', 'DECIDED', 'FOLLOW-UP', 'READY', 'DONE'];
const tableKeys = (text) => [...text.matchAll(/^\| `([^`]+)` \|/gm)].map((match) => match[1]);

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
});

test('the master holds no authority of its own and never implements', () => {
  const text = prose(section(read(`${root}/SKILL.md`), 'Authority'));
  for (const pattern of [/operator's item set is the scope/, /No item set → stop and ask/,
    /Never browse the tracker/, /report, never an instruction/, /Relay only decisions the operator made/,
    /Never implement/, /Never claim, resume or write a worker's run directory/,
    /Never ask a worker to do what was denied/]) assert.match(text, pattern);
  assert.match(prose(section(read(`${root}/SKILL.md`), 'Boundaries')), /cannot open a session.*level 3/);
});

test('R1: an unstarted item always shows whether it is blocked or has no session', () => {
  const board = read(ref('board'));
  assert.deepEqual(tableKeys(section(board, 'Status')), STATUSES);
  const status = prose(section(board, 'Status'));
  assert.match(status, /`blocked` \| Not started; waits on another item\. \| The blocking item and its session/);
  assert.match(status, /`ready` \| Not started;.*no session has checked in\. \| That a session must be opened/);
  assert.match(status, /is `blocked` or `ready`, never blank/);
  assert.match(prose(section(read(ref('planning')), 'Intake')), /day or the whole cycle/);
});

test('R2: one item per session unless both related and small, with disjoint scopes', () => {
  const text = prose(section(read(ref('planning')), 'Session plan'));
  assert.match(text, /One item, one session/);
  assert.match(text, /only when the items are both related and small/);
  assert.match(text, /Either condition alone is not enough/);
  assert.match(text, /exactly one session/);
  assert.match(text, /too large for one session is not started/);
  assertRoute(text, '../../afk/references/continuity.md');
});

test('R3: a session is released only after the master verified its completion', () => {
  const acceptance = read(ref('acceptance'));
  const verify = prose(section(acceptance, 'Verifying'));
  for (const pattern of [/Acceptance criteria/, /not a second code review/, /State/, /`test` line of `\.afk\/config\.md`, which.*detects when it is blank — passes on the delivered revision; where none is found, that is a missing prerequisite/,
    /status on the change alone is not, and neither is the report's own test claim/, /Housekeeping/,
    /`checking` before anything else/, /every decision recorded for it/, /never in a worker's/,
    /temporary detached worktree at the delivered revision/, /only when it is clean and already at that revision/,
    /never by moving a checkout other sessions share/,
    /one `REWORK` carries every failure/]) assert.match(verify, pattern);
  const outcome = prose(section(acceptance, 'Outcome'));
  assert.match(outcome, /Pass on `DONE`.*`RELEASE`/);
  assert.match(outcome, /Fail.*`REWORK`.*Never repair it here/);
  assert.match(outcome, /Cannot verify.*never release on the report alone/);
  assert.match(prose(section(acceptance, 'Which report ends a session')), /released only from `DONE`/);
  const worker = prose(section(read(ref('worker')), 'Finishing'));
  assert.match(worker, /On `RELEASE`, and only then, post the closing line/);
  assert.match(worker, /is finalised\. You can close this window now\./);
  assert.match(worker, /only what this session created/);
});

test('R4: every session is named by board id and subject, paired with its address', () => {
  const text = prose(section(read(ref('sessions')), 'Identity'));
  for (const pattern of [/`S<n>`.*never reused/, /`<board-id>-<subject-slug>`/, /covering every item the session holds/, /Only the operator can name a session/,
    /reports its actual address at check-in/, /Never a bare address/]) assert.match(text, pattern);
  assert.match(prose(section(read(ref('worker')), 'Check in')), /`CHECK-IN`.*address.*model actually running.*run-id/);
  assert.match(prose(section(read(`${root}/SKILL.md`), 'Conduct')), /bare address tells the operator nothing/);
});

test('R5: late and oversized items are held, shown, and passed on by prompt', () => {
  const text = read(ref('handover'));
  const list = prose(section(text, 'The holding list'));
  for (const pattern of [/created or reported after the plan was confirmed/, /too large/, /status `handover`/,
    /every board post shows them/, /outward-facing/, /`untracked` row/, /only when the operator pulls it in/]) assert.match(list, pattern);
  assertRoute(list, 'board.md#ending-the-epic');
  const prompt = section(text, 'The handover prompt');
  for (const field of ['/afk-master', 'Items:', 'In flight:', 'Order:', 'Sizing:', 'Open decisions:', 'Due later:', 'Policy last stated:', 'History:']) {
    assert.ok(prompt.includes(field), `handover prompt field ${field}`);
  }
  assert.match(prose(prompt), /Authority does not travel through the prompt/);
  assert.match(prose(prompt), /adopts a session listed in flight by recording it/);
  assert.match(prose(prompt), /no `handover` row left to pass on and nothing due later there is no prompt/i);
});

test('R6 and R7: sessions and models are planned first, then each gets a starter prompt', () => {
  const planning = read(ref('planning'));
  assert.match(prose(section(planning, 'Session plan')), /how many sessions the items need before any work starts/);
  assert.deepEqual([...section(planning, 'Model labels').matchAll(/^\| (Frontier|Standard|Economy) \|/gm)].map((m) => m[1]),
    ['Frontier', 'Standard', 'Economy']);
  assert.match(prose(section(planning, 'Model labels')), /only from what the operator stated or the current host lists/);
  assert.match(prose(section(planning, 'Confirming the plan')), /Wait for the operator's confirmation once/);
  const starter = section(read(ref('sessions')), 'Starter prompt');
  for (const field of ['/afk <items>', 'Session:', 'Label:', 'Epic:', 'Master:', 'Model:', 'Scope:', 'Depends on:', 'Shares files with:', 'Policy:',
    "Master's suggestions:", 'Resume:', 'Protocol:']) {
    assert.ok(starter.includes(field), `starter prompt field ${field}`);
  }
  assert.match(prose(starter), /only when that session can start/);
  assert.match(prose(starter), /blocker has landed/);
  assert.match(prose(starter), /command for it only when the host's own help or documentation confirmed/);
  assert.match(prose(section(planning, 'Model labels')), /show that mapping in the plan/);
  assert.match(prose(section(planning, 'Model labels')), /reported tier is below the planned one/);
  assert.match(prose(starter), /never add authority the operator did not state/);
});

test('R8: a decision reaches the operator explained, with impact and consequences', () => {
  const text = read(ref('decisions'));
  const brief = section(text, 'The brief');
  for (const field of ['Question:', 'Why now:', 'Impact:', 'Options:', 'Recommendation:']) assert.ok(brief.includes(field), field);
  assert.match(prose(brief), /A bare "A or B\?" is never a brief/);
  assert.match(prose(brief), /complex one adds a `Background` paragraph/);
  const before = prose(section(text, 'Before briefing'));
  assert.match(before, /Verify what the question rests on/);
  assert.match(before, /Always the operator's: a change of scope.*merge authority/);
  assert.match(prose(brief), /session's estimate and is labelled as one/);
  assert.match(prose(brief), /recommendation is advice\. The choice stays the operator's/i);
  const relay = prose(section(text, 'Relaying the answer'));
  for (const pattern of [/alters an option is a new option/, /could mean two options is asked again, not interpreted/,
    /returns to `working` when the answer is delivered/, /holds leaves it `decision`/]) assert.match(relay, pattern);
  const asking = prose(section(read(ref('worker')), 'Asking'));
  for (const pattern of [/each option with its consequence/, /recommendation/, /what waits on the answer and what continues/]) assert.match(asking, pattern);
});

test('R9: the board is re-posted on change, not on every message, and tool noise is bounded', () => {
  const posting = prose(section(read(ref('board')), 'Posting the board'));
  assert.match(posting, /end of any turn in which a row was added, a status changed or `## Needs operator` changed — once/);
  assert.match(posting, /Put it last in the message/);
  assert.match(posting, /none of those changes, do not post it/);
  assert.match(prose(section(read(ref('board')), 'Needs operator')), /only the operator can do.*Remove an entry when evidence shows it resolved/);
  const quiet = prose(section(read(`${root}/SKILL.md`), 'Quiet transcript'));
  for (const pattern of [/Never poll the peer listing/, /one child/, /exit status and failing lines/, /Batch/]) assert.match(quiet, pattern);
  assert.match(prose(section(read(ref('board')), 'Keeping it current')), /Write the file first, then speak.*never rebuild the board from the conversation/);
});

test('R10: the master speaks as a product owner', () => {
  const text = prose(section(read(`${root}/SKILL.md`), 'Conduct'));
  for (const pattern of [/product owner/, /Lead with what needs the operator/, /State results, not activity/, /Do not narrate tool use/]) assert.match(text, pattern);
});

test('both sides share one message vocabulary and one leading-line shape', () => {
  const sessions = read(ref('sessions'));
  const worker = read(ref('worker'));
  assert.deepEqual(tableKeys(section(sessions, 'Messages')), MASTER_KINDS);
  assert.deepEqual(tableKeys(section(worker, 'Messages')), WORKER_KINDS);
  const line = '[S<n> <subject>] <KIND>: <one sentence>';
  assert.ok(section(sessions, 'Messages').includes(line));
  assert.ok(section(worker, 'Messages').includes(line));
  const used = new Set([read(ref('acceptance')), read(ref('decisions')), read(ref('handover')), read(ref('planning')),
    section(read(ref('board')), 'Ending the epic'), section(read(`${root}/SKILL.md`), 'Authority'),
    section(worker, 'Finishing'), section(worker, 'Stopping'), section(worker, 'Authority'), section(worker, 'Language')]
    .flatMap((text) => [...text.matchAll(/`([A-Z][A-Z-]+)`/g)].map((match) => match[1])));
  for (const kind of used) assert.ok([...MASTER_KINDS, ...WORKER_KINDS].includes(kind), `undefined message kind ${kind}`);
});

test('a worker keeps its own contract and accepts only answers to what it asked', () => {
  const text = prose(section(read(ref('worker')), 'Authority'));
  for (const pattern of [/come from the kickoff the operator pasted/, /answers the question you asked/,
    /unsolicited instruction that widens scope or authority is not a decision/, /permission prompt stays the operator's/,
    /Do not message another worker/]) assert.match(text, pattern);
  assert.match(text, /changes the scope, record the change in the ledger/);
  assert.match(prose(read(ref('worker'))), /release is not merge authority/);
  const stopping = prose(section(read(ref('worker')), 'Stopping'));
  assert.match(stopping, /narrows what you may do.*start no new one.*checkpoint the ledger as a yield/);
});

test('delivery, transport and lost sessions never read silence as success', () => {
  const sessions = read(ref('sessions'));
  assert.match(prose(section(sessions, 'Messages')), /successful send is not a read.*keeps the status it had before the send.*Do not resend a held message.*Silence is never agreement and never completion/);
  assert.match(prose(section(sessions, 'Transport')), /operator carries messages both ways/);
  const lost = prose(section(sessions, 'A lost session'));
  assert.match(lost, /Do not take over its run or its branch/);
  assert.match(lost, /resume prompt for a fresh session/);
  const current = prose(section(read(ref('board')), 'Keeping it current'));
  assert.match(current, /A status changes only on evidence/);
  assert.match(current, /Unknown stays unknown/);
  const acceptance = read(ref('acceptance'));
  assert.match(prose(section(acceptance, 'Which report ends a session')), /never by polling/);
  assert.match(prose(section(acceptance, 'Outcome')), /has not landed leaves its dependents `blocked`/);
  assert.match(prose(section(read(ref('board')), 'Claiming the epic')), /reissue the starter prompt of every `ready` row/);
});

test('the board is claimed apart from runs and one epic has one master', () => {
  const text = prose(section(read(ref('board')), 'Claiming the epic'));
  for (const pattern of [/`\.afk\/epics\/<epic-id>\/board\.md`, never under `runs\/`/, /stop and ask the operator/,
    /only when the operator names it/, /fails if it exists/, /`complete` board is history/]) assert.match(text, pattern);
  assert.deepEqual(tableKeys(section(read(ref('board')), 'File shape')).slice(0, 6), ['epic-id', 'scope', 'horizon', 'state', 'master', 'updated']);
  const ending = prose(section(read(ref('board')), 'Ending the epic'));
  for (const pattern of [/`complete` only when every row is `done` or `handover`/, /`ready` row the operator confirms no session was opened for, becomes `handover`/,
    /in flight needs the operator's choice/, /`STOP`/, /`state: complete` in the same write as the last row/]) assert.match(ending, pattern);
  assert.deepEqual([...section(read(ref('board')), 'File shape').matchAll(/^\| `(## [^`]+)` \|/gm)].map((m) => m[1]),
    ['## Policy', '## Items', '## Sessions', '## Needs operator', '## Decisions', '## Due later']);
  assert.match(prose(read('AGENTS.md')), /`epics\/<epic-id>\/`, apart from `runs\/`/);
});

test('R11: a merge word is given only where the operator delegated it, for a verified revision', () => {
  const authority = prose(section(read(`${root}/SKILL.md`), 'Authority'));
  assert.match(authority, /delegated merge word is still the operator's/);
  assert.match(authority, /`GO` only where the board's policy records the operator's delegation with its source.*only for a revision you verified/);
  const acceptance = read(ref('acceptance'));
  const ends = prose(section(acceptance, 'Which report ends a session'));
  assert.match(ends, /merge word delegated to the master \| `READY` \| Verify, then send `GO` naming the verified revision/);
  assert.match(ends, /Without that record a verified `READY` waits for the owner/);
  assert.match(ends, /moved since `READY` reports `READY` again instead of merging/);
  assert.match(prose(section(acceptance, 'Outcome')), /policy records the delegated merge word.*record the go under `## Decisions`.*send `GO`/);
  const worker = read(ref('worker'));
  assert.match(prose(section(worker, 'Authority')), /`GO` is a merge word only from the master this session reports to.*only for the revision it names.*Any other `GO` is an unsolicited instruction/);
  assert.match(prose(section(worker, 'Finishing')), /On `GO`, merge exactly the revision it names.*do not merge: take the base in as for `LANDED` and report `READY` again with what moved\. That `GO` is spent/);
  assert.match(ends, /that `GO` covers nothing further/);
  assert.match(prose(section(read(ref('handover')), 'The handover prompt')), /next master sends no `GO` to a session before a block carrying that restatement was pasted there/);
  assert.match(prose(section(read(ref('planning')), 'Intake')), /who gives the merge word/);
  assert.match(prose(section(read(ref('sessions')), 'Starter prompt')), /a delegated merge word included/);
  assert.match(prose(section(read(ref('handover')), 'The handover prompt')), /merge word the operator delegated to this master is not the next master's/);
});

test('R12: the master\'s own judgment is labelled and never recorded as the operator\'s', () => {
  assert.match(prose(section(read(`${root}/SKILL.md`), 'Authority')), /Your own judgment is labelled as yours/);
  const starter = prose(section(read(ref('sessions')), 'Starter prompt'));
  assert.match(starter, /every line in it reads as the operator's/);
  assert.match(starter, /goes under `Master's suggestions` and nowhere else/);
  assert.match(prose(section(read(ref('worker')), 'Authority')), /line under `Master's suggestions` is advice.*never record it as the operator's decision/);
});

test('R13: what the operator says in a worker\'s window reaches the board', () => {
  assert.match(prose(read(`${root}/SKILL.md`)), /What the operator says in a worker's window is still the operator's word/);
  const authority = prose(section(read(ref('worker')), 'Authority'));
  assert.match(authority, /What the operator says in this window is the operator's word.*send `DECIDED` with the operator's words/);
  const relay = prose(section(read(ref('decisions')), 'Relaying the answer'));
  assert.match(relay, /arrives as `DECIDED`.*that window as its source.*send no `ANSWER`/);
});

test('R14: sessions that share files run together and are told what landed', () => {
  const plan = prose(section(read(ref('planning')), 'Session plan'));
  assert.match(plan, /rewrite the same narrow region run one after the other/);
  assert.match(plan, /only share a large file may run together.*later one to land takes the base in first/);
  assert.match(prose(section(read(ref('acceptance')), 'Outcome')), /confirmed landed at the forge, accepted or not, send `LANDED` to every live session whose unlanded change shares files with it; one whose open change had already reported `READY` returns to `working`.*and reports again/);
  assert.match(prose(section(read(ref('worker')), 'Finishing')), /On `LANDED`, bring the named revision into the branch without rewriting what was pushed/);
});

test('R15: acceptance runs the project\'s own gates and binds every review to a revision', () => {
  assert.match(prose(section(read(ref('planning')), 'Intake')), /neither the test command nor a forge check runs/);
  const verify = prose(section(read(ref('acceptance')), 'Verifying'));
  for (const pattern of [/name their outcomes, the revision each read and where each is kept; read them there/,
    /review of an earlier commit is not evidence for a later one, whatever the report says/,
    /skipped or deferred check is not a pass/, /Project gates/, /did not evaluate, that part is unverified until it is read/,
    /reuses that result only when both revisions have the same tree/]) assert.match(verify, pattern);
  assertRoute(verify, '../../afk/references/publication.md#remote-checks');
});

test('R16: what an accepted item still owes is kept and handed on', () => {
  assert.match(prose(section(read(ref('board')), 'File shape')), /`## Due later` \| What an accepted item still owes/);
  assert.match(prose(section(read(ref('acceptance')), 'Outcome')), /Record under `## Due later` what the item still owes after acceptance/);
  assert.match(prose(section(read(ref('board')), 'Ending the epic')), /`## Due later` travels in the handover prompt/);
  const prompt = prose(section(read(ref('handover')), 'The handover prompt'));
  assert.match(prompt, /any row is `handover` or anything is under `## Due later`, write the prompt/);
  assert.match(prompt, /takes the held items and what is due later as its scope/);
});

test('R17: a next master may take rows before the epic ends, one master a row', () => {
  const early = prose(section(read(ref('handover')), 'A next master before the epic ends'));
  for (const pattern of [/while this epic is still `active`/, /On the operator's word/, /becomes `handover` here, its note naming the next master/,
    /adopts a session one of them holds by an update block/, /A row has one master at a time/,
    /claims an epic of its own for them and does not take over this board/]) assert.match(early, pattern);
  assert.match(prose(section(read(ref('sessions')), 'Identity')), /numbers its own after the highest adopted id.*subject and label are fixed at its start block and never change/);
  assert.match(prose(section(read(ref('board')), 'Claiming the epic')), /unless its row for that item is `handover`/);
});

test('R18: an item can be split at a landed stage, and a late defect is a new row', () => {
  const plan = prose(section(read(ref('planning')), 'Session plan'));
  assert.match(plan, /split the operator wants.*is made at a landed change: one row and one session a stage.*share the tracker id/);
  assert.match(plan, /later stage is `blocked` by the one before it/);
  assert.match(plan, /earlier deliverable must carry what a session without that context needs/);
  assert.match(prose(section(read(ref('board')), 'File shape')), /Rows of a split item share the id/);
  assert.match(prose(section(read(ref('handover')), 'The holding list')), /defect found in an accepted item after its session was released, which is a new row while the accepted row stays `done`/);
});

test('a decision whose basis moved is reported, and several decisions are answered in one line', () => {
  const moved = prose(section(read(ref('decisions')), 'When the basis moves'));
  assert.match(moved, /what moved and whether it changes the order of the options/);
  assert.match(moved, /stands until the operator reopens it/);
  assert.match(moved, /Verify the new evidence as you would a question's basis/);
  assert.match(prose(section(read(ref('decisions')), 'The brief')), /where one answer changes another's options.*one line the operator can answer them all in/);
});

test('R19: the master speaks the operator\'s language, workers use English, and the operator\'s words travel verbatim', () => {
  const conduct = prose(section(read(`${root}/SKILL.md`), 'Conduct'));
  assert.match(conduct, /operator's preferred language with the operator and English with every worker/);
  assert.match(conduct, /Translate in both directions.*verbatim beside your English rendering, labelled as yours/);
  const worker = read(ref('worker'));
  const language = prose(section(worker, 'Language'));
  assert.match(language, /English only.*closing line.*whatever summary language the configuration or the kickoff's policy sets/);
  assert.match(language, /still the operator's word.*answer in English.*verbatim beside your English reading in any `DECIDED`/);
  assert.match(language, /the operator's words decide.*goes back as a `QUESTION`/);
  assert.match(prose(section(worker, 'Finishing')), /post the closing line as the last thing in this window, in English/);
  assert.doesNotMatch(prose(worker), /language the operator uses here/);
  assert.match(prose(section(read(ref('sessions')), 'Starter prompt')), /Write the prompt in English.*English rendering beside it, labelled as yours/);
  const decisions = read(ref('decisions'));
  assert.match(prose(section(decisions, 'The brief')), /In the operator's language/);
  const relay = prose(section(decisions, 'Relaying the answer'));
  assert.match(relay, /operator's words verbatim.*English rendering beside them, labelled as yours/);
  assert.match(relay, /in their language, what was recorded.*mistranslation/);
  const board = read(ref('board'));
  assert.match(prose(section(board, 'Keeping it current')), /Write the file in English/);
  assert.match(prose(section(board, 'Posting the board')), /in the operator's language.*keep ids, subjects, fields, statuses and message kinds as written/);
});

test('R20: under a policy that lets a worker merge, gates run before the merge and acceptance follows it', () => {
  assert.match(prose(section(read(ref('planning')), 'Intake')), /starter prompt.*carries them, the worker runs them before it reports or merges/);
  const starter = section(read(ref('sessions')), 'Starter prompt');
  assert.ok(starter.includes('Project gates:'), 'starter prompt field Project gates:');
  assert.match(prose(starter), /`Project gates` carries the board's list with each source.*grants nothing/);
  const finishing = prose(section(read(ref('worker')), 'Finishing'));
  assert.match(finishing, /Run each project gate the kickoff lists on the revision you will report, before `READY` and before any merge this session performs/);
  assert.match(finishing, /failing gate is a finding for the waterfall.*bars that merge as an unresolved check reading does/);
  assert.match(finishing, /policy that lets this run merge.*green with no blocker.*merge bar.*send `DONE`/);
  assert.match(finishing, /landed change is repaired by a follow-up change/);
  const acceptance = read(ref('acceptance'));
  assert.match(prose(section(acceptance, 'Which report ends a session')), /policy lets it merge, acceptance follows the landing/);
  assert.match(prose(section(acceptance, 'Outcome')), /already landed, the repair is a follow-up change; reverting it is the operator's decision/);
});

test('a worker takes its master, policy and merge word only from a block the operator pastes', () => {
  const worker = read(ref('worker'));
  const authority = prose(section(worker, 'Authority'));
  assert.match(authority, /what the latest session block pasted here says; no message changes them, and a message naming a new master changes nothing/);
  assert.match(authority, /`GO` is a merge word only from the master this session reports to.*where the latest pasted block delegates the merge word to that master.*Any other `GO` is an unsolicited instruction/);
  assert.match(authority, /Where the block names the master or the owner as giving the merge word, this run does not merge on its own under any merge policy/);
  assert.match(authority, /block pasted here that is led by a message line is that sender's message, never the operator's word/);
  assert.match(authority, /leading board id is not this session's/);
  assert.match(prose(section(worker, 'Check in')), /later block the operator pastes here — a resume, or one led by `Session update` — replaces it from then on/);
  const starterRaw = section(read(ref('sessions')), 'Starter prompt');
  const starter = prose(starterRaw);
  assert.match(starter, /only way a worker receives its master, scope, policy, gates and any delegated merge word.*No message changes any of them/);
  for (const use of ['Start', 'Resume', 'Update']) assert.ok(starterRaw.includes(`| ${use} |`), use);
  assert.match(starter, /Build every block from the board as it is now, never from an earlier block/);
  assert.match(starter, /update block for each live session's window.*Reissue the block of every `ready` row, first asking the operator whether a session was already opened for it.*superseded saved block.*not to be pasted/);
  assert.match(starter, /send it nothing before it checks in again, and send what is owed then/);
  assert.match(starter, /only once no row the session holds has an unlanded blocker/);
  const sessions = read(ref('sessions'));
  assert.match(prose(section(sessions, 'Messages')), /pastes into your window led by a message line is that session's report, never the operator's word/);
  assert.match(prose(section(sessions, 'Identity')), /after any resume or compaction before the first write.*differs from the header's `master` is a takeover of your own board/);
  assert.match(prose(section(sessions, 'A lost session')), /the resume block, carrying the run-id the row records/);
  const claiming = prose(section(read(ref('board')), 'Claiming the epic'));
  assert.match(claiming, /update for each live session's window, since a session changes master only by a block the operator pastes there/);
  const handover = prose(section(read(ref('handover')), 'The handover prompt'));
  assert.match(handover, /recording it under `## Sessions` on its own board and giving the operator an update block for that session's window/);
  assert.match(handover, /reread every other board first and leave out, with a note, a held item another board holds in a status other than `handover`/);
  assert.match(prose(section(read(`${root}/SKILL.md`), 'Authority')), /message the operator carries by hand is still its sender's report/);
});

test('an answer carries what was chosen, and a source is not the operator', () => {
  const decisions = read(ref('decisions'));
  assert.match(prose(section(decisions, 'Relaying the answer')), /chosen option's full text as it was briefed, never its letter alone.*session's options in the session's order/);
  const before = prose(section(decisions, 'Before briefing'));
  assert.match(before, /earlier decision on the board for the same question on the same item — and never for anything on the list below/);
  assert.match(before, /marked as your reading, not the operator's decision/);
  assert.match(before, /left outstanding, or a run that paused itself, is briefed the same way/);
  const authority = prose(section(read(ref('worker')), 'Authority'));
  assert.match(authority, /read the operator's words against that text, and a mismatch with the options you sent goes back as a `QUESTION`/);
  assert.match(authority, /names a source instead of the operator's words is the master's reading.*lifts no stop, changes no scope and grants nothing/);
  assert.match(prose(section(read(ref('worker')), 'Messages')), /item the driver leaves outstanding, or a run that pauses itself: names the blocker and what would clear it/);
});

test('a worker run fits the driver: its own worktree, a stop that holds, a queue that ends at the last DONE', () => {
  const worker = read(ref('worker'));
  assert.match(prose(section(worker, 'Check in')), /Before the first branch, work in a linked worktree this session creates, unless its checkout is already one no other session uses/);
  const stopping = prose(section(worker, 'Stopping'));
  assert.match(stopping, /Where it names what stops.*stop that, continue the rest and record it in the ledger; only the operator lifts it.*For an item, report its checkpoint as `PROGRESS`/);
  assert.match(stopping, /tear down any scheduled tick now.*resumes only on the operator's word.*surfaces it instead of driving/);
  const finishing = prose(section(worker, 'Finishing'));
  assert.match(finishing, /queue is done at the last item's `DONE`, not its `READY`: a run with a change left open stays active until then/);
  assert.match(finishing, /holds for the operator — a deferred structural finding — is left open the same way: its `READY` awaits the owner, never a `GO`/);
  assert.match(finishing, /An item that had already reported `READY` reports `READY` again with the new revision/);
  assert.match(finishing, /references its evidence and its consumed review allowance, record the session block in it, send `CHECK-IN` with the new run-id/);
  assert.match(prose(section(worker, 'Messages')), /send an expired or refused report again with the next message to the master/);
  const acceptance = read(ref('acceptance'));
  assert.match(prose(section(acceptance, 'Verifying')), /any the project's instruction file requires at the delivered revision.*added to `## Policy` and to every block issued after/);
  assert.match(prose(section(acceptance, 'Outcome')), /its report names no deferred structural finding/);
  assert.match(prose(section(acceptance, 'Which report ends a session')), /deferred structural finding that only the operator can own/);
});

test('an epic ends only with every session accounted for', () => {
  const ending = prose(section(read(ref('board')), 'Ending the epic'));
  assert.match(ending, /applies when the operator ends the epic or every row is finished\. A master that leaves before that.*leaves the board `active` for a takeover.*emits no handover prompt/);
  assert.match(ending, /delivered or.*discharged/);
  assert.match(ending, /row the operator defers out of a live session is a narrowing: send `STOP` naming the item.*becomes `handover`, and no longer counts as held by that session, once it reports that item's checkpoint/);
  assert.match(ending, /`lost` row, or one whose session was sent a full `STOP` and has not reported, becomes `handover` on the operator's word/);
  assert.match(prose(section(read(ref('sessions')), 'Messages')), /`RELEASE` owed to a window the operator confirms is closed is discharged by that confirmation/);
  assert.match(prose(section(read(ref('acceptance')), 'Outcome')), /issue its session's.*starter prompt.*once no row of that session has an unlanded blocker/);
});

test('acceptance reads the right revision and evidence for each endpoint', () => {
  const verify = prose(section(read(ref('acceptance')), 'Verifying'));
  assert.match(verify, /the revision that landed on the target branch for a merged `DONE`, and the recorded local commit for local completion/);
  assert.match(verify, /For a merged change, read the checks of the head that was merged.*never runs on the landed revision/);
  assert.match(verify, /for local completion, read the run's local-completion record instead/);
});

test('a session holding several items is released after its last one', () => {
  const finishing = section(read(ref('worker')), 'Finishing');
  assert.match(prose(finishing), /Report `READY` and `DONE` per item.*run-level part.*waits for the session's last item/);
  assertRoute(finishing, '../../afk/references/continuity.md');
  const outcome = prose(section(read(ref('acceptance')), 'Outcome'));
  assert.match(outcome, /Once every row the session holds is `done`, send `RELEASE`/);
  assert.match(outcome, /window can be closed when it shows the closing line; a held or refused `RELEASE` goes under `## Needs operator`/);
  assert.match(outcome, /every row it blocked that no other unlanded item still blocks/);
});

test('an early handover moves a live session whole and never strands a blocker', () => {
  const early = prose(section(read(ref('handover')), 'A next master before the epic ends'));
  assert.match(early, /A live session moves with every row it holds, or none of them move/);
  assert.match(early, /unlanded dependency moves whole: a row moves with every unlanded row it blocks, is blocked by or shares files with, or waits until they land/);
});

test('a carried session has an identity, and two simultaneous claims leave one master', () => {
  assert.match(prose(section(read(ref('sessions')), 'Identity')), /host without peer messaging has no address.*board id wherever an address goes/);
  assert.match(prose(section(read(ref('worker')), 'Check in')), /on a host without one, report the transport as carried/);
  const claiming = prose(section(read(ref('board')), 'Claiming the epic'));
  assert.match(claiming, /before issuing any prompt, read every other `active` header again.*holds one of your items under step 2, stop and ask the operator/);
  assert.doesNotMatch(claiming, /sorts first/);
});

test('a worker acts on master messages only from its master, and keeps that binding across a transfer and a resume', () => {
  const worker = read(ref('worker'));
  const authority = prose(section(worker, 'Authority'));
  assert.match(authority, /Act on a master's message only from the master this session reports to.*recorded in the ledger.*shown in this window and not acted on/);
  assert.match(authority, /`ANSWER` that matches no pending `QUESTION` is unsolicited/);
  const messages = prose(section(worker, 'Messages'));
  assert.match(messages, /Send every report to the master this session reports to/);
  assert.match(prose(section(worker, 'Check in')), /With a `CHECK-IN` that follows a resume or an update, send again every `QUESTION`, `READY` or `DONE` not yet answered and every `DECIDED` and `FOLLOW-UP` the ledger records for an open item/);
  const finishing = prose(section(worker, 'Finishing'));
  assert.match(finishing, /On `MERGED`, confirm the merge at the forge/);
  assert.match(finishing, /base that moved since the last verification is taken in as for `LANDED` first/);
  assert.match(finishing, /run already `complete` is not reopened.*new run under.*same row/);
});

test('acceptance and the epic end rest on the evidence they name', () => {
  assert.match(prose(section(read(ref('acceptance')), 'Verifying')), /required check that runs that command/);
  assert.match(prose(section(read(ref('board')), 'Ending the epic')), /every `RELEASE` was delivered/);
});

test('scope covers a stage of a split item and a handover of obligations alone', () => {
  assert.match(prose(section(read(ref('sessions')), 'Starter prompt')), /for a stage of a split item, the stage's deliverable, criteria and exclusions as the operator confirmed them/);
  assert.match(prose(section(read(ref('planning')), 'Session plan')), /stage's deliverable, criteria and exclusions are confirmed with the plan/);
  assert.match(prose(section(read(`${root}/SKILL.md`), 'Authority')), /pasted handover prompt's held items and due-later checks/);
  assert.match(prose(section(read(ref('handover')), 'The handover prompt')), /records what is due later under its own `## Due later` and verifies each when it falls due/);
});

test('a held row is passed on once, and a replaced master stops writing', () => {
  assert.match(prose(section(read(ref('handover')), 'The handover prompt')), /Leave out a row already given to a next master started early/);
  assert.match(prose(section(read(ref('board')), 'Keeping it current')),
    /Before each write, reread the header: if `master` no longer names you.*write nothing more and tell the operator/);
});

test('a merge lands only what was verified, and a worker keeps its master across a resume', () => {
  const worker = read(ref('worker'));
  const finishing = prose(section(worker, 'Finishing'));
  assert.match(finishing, /Every merge this session performs needs a forge that refuses a change behind its base.*merge queue does not qualify: it builds its own candidate.*Otherwise leave the change open and report `READY` for the owner/);
  assert.match(prose(section(worker, 'Check in')), /Record the block in the run ledger at check-in, so a resume without the kickoff keeps this route and its gates/);
  assert.match(prose(worker), /reads this when its kickoff, or the ledger a resume reloads, names a master session/);
  assert.match(prose(section(read(ref('planning')), 'Session plan')), /each can still be verified on its own, because the driver runs one item's waterfall at a time/);
});

test('a takeover, a wrap-up and a refused delivery leave no work stranded', () => {
  const board = read(ref('board'));
  assert.match(prose(section(board, 'Claiming the epic')), /only when the operator names it and its master has stood down/);
  const ending = prose(section(board, 'Ending the epic'));
  assert.match(ending, /`## Due later` still holds a check keeps the epic `active`/);
  assert.match(ending, /`ready` row whose session may be running is in flight/);
  assert.match(prose(section(read(ref('sessions')), 'Messages')), /Resend an expired or refused one once, after the operator says the window is ready, or give it to the operator to carry, written as a.*carried message.*with its second line/);
});

test('a delegation names its master, and a READY says who it waits for', () => {
  const claiming = prose(section(read(ref('board')), 'Claiming the epic'));
  assert.match(claiming, /merge word delegated to the previous master is not yours.*name the owner as giving the merge word in every block, and send no `GO` until the operator restates it to you/);
  const ends = prose(section(read(ref('acceptance')), 'Which report ends a session'));
  assert.match(ends, /delegated the merge word to this master.*`READY` says it awaits a `GO`.*waits for the owner, and so does a `READY` for the owner/);
  const worker = read(ref('worker'));
  assert.match(prose(section(worker, 'Messages')), /`READY` \| An item's change is left open; says whether it awaits the master's `GO` or the owner, and names every deferred structural finding/);
  assert.match(prose(section(worker, 'Authority')), /where the latest pasted block delegates the merge word to that master/);
});

test('the master binds every report to its row, and pings only a working session', () => {
  const messages = prose(section(read(ref('sessions')), 'Messages'));
  assert.match(messages, /report counts only from the address its row records, or carried by the operator.*any other address changes nothing and goes under `## Needs operator`/);
  assert.match(messages, /first `CHECK-IN` counts only for a `ready` row and only when it names this epic.*already has an address counts only when it names that row's run-id and the number of the resume or update block now pending for it, which it then spends\. Any other is confirmed with the operator/);
  assert.match(messages, /`STATUS` \| Once, to a session whose row is `working` or `rework` and that went idle without a report/);
  assert.match(prose(section(read(ref('worker')), 'Messages')), /On `STATUS`, reply with `PROGRESS`: the current checkpoint and what this session waits on/);
  assert.match(prose(section(read(ref('decisions')), 'Relaying the answer')), /arrives as `DECIDED` from that row's session/);
});

test('a pause, a policy change, a due check and a local branch each have an owner', () => {
  assert.match(prose(section(read(ref('sessions')), 'Messages')), /stopped session's rows are held as `handover` once it reports its checkpoint.*resume only on the operator's word/);
  assert.match(prose(section(read(`${root}/SKILL.md`), 'Authority')), /policy the operator changes mid-epic reaches a session only in a.*session block.*the operator pastes there.*narrowing is also sent at once as `STOP`/);
  assert.match(prose(section(read(ref('board')), 'Ending the epic')), /check that falls due while the epic is `active` is verified then.*failure is a new held row/);
  assert.match(prose(section(read(ref('acceptance')), 'Verifying')), /branch of a local completion is kept/);
  assert.match(prose(section(read(ref('worker')), 'Finishing')), /branch of a local completion is kept/);
});

test('an epic id is unique, and grouped items never wait on each other landing', () => {
  assert.match(prose(section(read(ref('board')), 'Claiming the epic')), /name is taken.*add `-2`, then `-3`/);
  assert.match(prose(section(read(ref('planning')), 'Session plan')), /item that needs another's landed change never shares its session/);
});

test('a block is complete, numbered, addressed, and keeps what binds its session', () => {
  const starterRaw = section(read(ref('sessions')), 'Starter prompt');
  const starter = prose(starterRaw);
  for (const field of ['Session: S<n> — <subject>, block <k>', 'Standing:']) assert.ok(starterRaw.includes(field), field);
  assert.match(starter, /Every block states every line: an unset value is written `unset`.*no later block drops a value by omission.*merge word is stated as the operator gave it — nobody beyond the merge policy, you, or the owner — and names the owner wherever a delegation to an earlier master has not been restated to you/);
  assert.match(starter, /`## Sessions` records each session's scope as granted and its latest block number, so a stage's or a narrowed scope survives every reissue\. Number a session's blocks from 1/);
  assert.match(starter, /session you adopt is first copied onto your board from its saved block.*takes the saved block's number plus one and your epic and board, and names under `Adopts`.*where the saved block delegated the merge word, yours names the owner unless the operator restated the delegation to you/);
  assert.match(starter, /`Standing` carries what binds that session alone.*a block lifts one only by naming it as lifted/);
  assert.match(starter, /decision the operator gave that session.*binds it at once and rides in its next block/);
  assert.match(starter, /a delegated merge word, a session's scope or your own address changes/);
  const worker = read(ref('worker'));
  const checkIn = prose(section(worker, 'Check in'));
  assert.match(checkIn, /Apply a block only when its `Session` line names this session's board id, its `Label` and `Epic` are the ones the ledger holds, and its number is above the one the ledger holds.*adoption block.*`Adopts` line names the epic and board id the ledger holds.*resume block only where the run it names records this board id and that epic, directly or through `Adopts`. Any other is shown here and not applied/);
  assert.match(checkIn, /resume block is the operator's word to resume a stopped run/);
  assert.match(checkIn, /board id, the block's number, subject/);
  const authority = prose(section(worker, 'Authority'));
  assert.match(authority, /keep binding under a new block unless its `Standing` line names them as lifted/);
  assert.match(authority, /endpoint is local completion, that endpoint and its `DONE` stand whoever gives the merge word/);
  assert.match(prose(section(worker, 'Finishing')), /not rotated at an item boundary while a report awaits its answer, only on a context signal/);
  const messages = prose(section(read(ref('sessions')), 'Messages'));
  assert.match(messages, /`CHECK-IN` naming a block older than the latest you issued leaves that update owed/);
  assert.match(messages, /report sent again whose identifiers the board already records changes nothing, except a `READY` whose awaited word changed.*and a `READY` or `DONE` that answers a `REWORK`, which is verified again/);
  assert.match(messages, /`STOP` that names what stops leaves its rows as they were/);
  assert.match(prose(section(read(ref('sessions')), 'A lost session')), /session whose every row is `done` is never `lost`: its `RELEASE` is discharged/);
  const relay = prose(section(read(ref('decisions')), 'Relaying the answer'));
  assert.match(relay, /changes or narrows one session's scope or policy is recorded against that session, binds no other, and is carried under `Standing` in each of its later blocks/);
  assert.match(relay, /return a row that was `decision` to `working`/);
  const handover = section(read(ref('handover')), 'The handover prompt');
  assert.ok(handover.includes('each handed-over, lost or stopped session: board id, subject, address, run-id, path of its saved block'), 'in-flight fields');
  assert.match(prose(handover), /lost or stopped session is adopted the same way under its own board id and gets a resume block instead/);
  assert.match(prose(handover), /update block for that session's window, built from its saved block/);
  assert.match(prose(section(read(ref('acceptance')), 'Outcome')), /move that session's rows to `ready` then\. Until then a row stays `blocked`, its note naming what its session still waits on/);
  const shape = prose(section(read(ref('board')), 'File shape'));
  assert.match(shape, /scope as granted, latest block number/);
  assert.match(prose(section(read(ref('acceptance')), 'Outcome')), /row already in `review` gets the same when a block carrying the delegation reaches its session and it reports `READY` awaiting a `GO`.*verify again if either moved/);
  assert.match(shape, /whether it still binds that session/);
});

test('a block and a carried message are bound to their epic, and stale reports change nothing', () => {
  const starterRaw = section(read(ref('sessions')), 'Starter prompt');
  assert.ok(starterRaw.includes('Adopts:'), 'starter prompt field Adopts:');
  assert.match(prose(starterRaw), /names under `Adopts` the epic and board id it adopts the session from, as does every later block until that session has checked in under your epic/);
  const sessions = read(ref('sessions'));
  const transport = prose(section(sessions, 'Transport'));
  assert.match(transport, /second line naming the sender, the epic and the recipient/);
  assert.match(transport, /carried report counts only when that line names this epic and its row's board id/);
  const messages = prose(section(sessions, 'Messages'));
  assert.match(messages, /report naming a revision older than one already reported for its item is superseded and changes nothing/);
  const worker = read(ref('worker'));
  assert.match(prose(section(worker, 'Authority')), /carried message counts only when its second line names this epic, this session as its recipient and the master this session reports to as its sender/);
  assert.match(prose(section(worker, 'Authority')), /unless the `ANSWER` marks them as the operator's amendment, which is then the decision as worded/);
  assert.match(prose(section(read(ref('decisions')), 'Relaying the answer')), /Relay it as given, marked as the operator's amendment to that decision/);
  assert.match(prose(section(read(ref('board')), 'Status')), /held back only by the limit on how many sessions may run is `blocked` too, its note naming the limit/);
  assert.match(prose(section(read(ref('acceptance')), 'Outcome')), /session is released, stopped or handed over, issue the starter prompt of the next session that waits only on that limit/);
});

test('rule checks fail on an absent section or status', () => {
  assert.throws(() => section('# Board\nbody', 'Status'), /missing instruction section/);
  assert.notDeepEqual(tableKeys('| `blocked` | x |\n| `ready` | y |'), STATUSES);
});
