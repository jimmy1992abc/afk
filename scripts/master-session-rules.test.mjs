import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readInstruction as read, section, assertRoute, localLinks, checkInstructionLink } from './instruction-test-helpers.mjs';

const root = 'skills/afk-master';
const ref = (name) => `${root}/references/${name}.md`;
const prose = (text) => text.replace(/\s+/g, ' ');
const references = ['planning', 'board', 'sessions', 'decisions', 'acceptance', 'handover', 'worker'];
const STATUSES = ['blocked', 'ready', 'working', 'decision', 'review', 'checking', 'rework', 'done', 'lost', 'handover'];
const MASTER_KINDS = ['ANSWER', 'GO', 'MERGED', 'LANDED', 'REWORK', 'RELEASE', 'STOP', 'STATUS', 'MASTER'];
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
  for (const pattern of [/Acceptance criteria/, /not a second code review/, /State/, /`test` line of `\.afk\/config\.md`, else the detected default — passes on the delivered revision/,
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
    "Master's suggestions:", 'Protocol:']) {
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
  assert.match(prose(section(read(ref('handover')), 'The handover prompt')), /next master sends no `GO` to a session before it reports that restatement/);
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
  assert.match(prose(section(read(ref('acceptance')), 'Outcome')), /send `LANDED` to every live session whose unlanded change shares files with it; one whose open change had already reported `READY` returns to `working` and reports again/);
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
    /adopts a session one of them holds by sending it `MASTER`/, /A row has one master at a time/,
    /claims an epic of its own for them and does not take over this board/]) assert.match(early, pattern);
  assert.match(prose(section(read(ref('sessions')), 'Identity')), /numbers its own after the highest adopted id/);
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

test('a worker changes master, and takes a later master\'s GO, only on the operator\'s word in its window', () => {
  const worker = read(ref('worker'));
  assert.match(prose(section(worker, 'Authority')),
    /`GO` is a merge word only from the master this session reports to.*The master the pasted kickoff names holds it when that kickoff delegates the merge word to it.*later master holds it only once the operator restates the delegation in this window.*Any other `GO` is an unsolicited instruction/);
  const messages = prose(section(worker, 'Messages'));
  assert.match(messages, /On `MASTER`, ask the operator in this window to confirm the new master.*Adopt it only on the operator's word here and only when that board lists this session.*keep reporting to the master you have/);
  assert.doesNotMatch(messages, /after a `MASTER`, that address is the master/);
  assert.match(prose(section(read(ref('sessions')), 'Messages')), /`MASTER` \| A new master address and its board.*only on the operator's word in its window/);
  const handover = prose(section(read(ref('handover')), 'The handover prompt'));
  assert.match(handover, /recording it under `## Sessions` on its own board, then sending it `MASTER` naming that board/);
  assert.match(handover, /operator restates it in each live session's window.*sends no `GO` to a session before it reports that restatement as `DECIDED`/);
  assert.match(prose(section(read(ref('board')), 'Claiming the epic')), /Each adopts you only on the operator's word in its window/);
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
  assert.match(messages, /Record the adopted master, its board and the operator's words in the run ledger, and reload them on resume/);
  assert.match(messages, /send again every `QUESTION`, `READY` or `DONE` the old master has not answered/);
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
  assert.match(finishing, /Every merge this session performs goes through a forge that refuses a change behind its base, or through its merge queue.*where the forge enforces neither, leave the change open and report `READY`/);
  assert.match(prose(section(worker, 'Check in')), /Record the master, its board and this board id in the run ledger at check-in/);
  assert.match(prose(worker), /reads this when its kickoff, or the ledger a resume reloads, names a master session/);
  assert.match(prose(section(read(ref('planning')), 'Session plan')), /each can still be verified on its own, because the driver runs one item's waterfall at a time/);
});

test('a takeover, a wrap-up and a refused delivery leave no work stranded', () => {
  const board = read(ref('board'));
  assert.match(prose(section(board, 'Claiming the epic')), /only when the operator names it and its master has stood down/);
  const ending = prose(section(board, 'Ending the epic'));
  assert.match(ending, /`## Due later` still holds a check keeps the epic `active`/);
  assert.match(ending, /`ready` row whose session may be running is in flight/);
  assert.match(prose(section(read(ref('sessions')), 'Messages')), /Resend an expired or refused one once, after the operator says the window is ready, or give it to the operator to carry/);
});

test('rule checks fail on an absent section or status', () => {
  assert.throws(() => section('# Board\nbody', 'Status'), /missing instruction section/);
  assert.notDeepEqual(tableKeys('| `blocked` | x |\n| `ready` | y |'), STATUSES);
});
