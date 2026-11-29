import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readInstruction as read, section, assertRoute, localLinks, checkInstructionLink } from './instruction-test-helpers.mjs';

const root = 'skills/afk-master';
const ref = (name) => `${root}/references/${name}.md`;
const prose = (text) => text.replace(/\s+/g, ' ');
const references = ['planning', 'board', 'sessions', 'decisions', 'acceptance', 'handover', 'worker'];
const STATUSES = ['blocked', 'ready', 'working', 'decision', 'review', 'checking', 'rework', 'done', 'lost', 'handover'];
const MASTER_KINDS = ['ANSWER', 'MERGED', 'REWORK', 'RELEASE', 'STOP', 'STATUS', 'MASTER'];
const WORKER_KINDS = ['CHECK-IN', 'PROGRESS', 'QUESTION', 'FOLLOW-UP', 'READY', 'DONE'];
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
  assert.match(prose(driver), /Kickoff names a master session.*keeps its own scope, roles and ledger/);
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
  for (const pattern of [/Acceptance criteria/, /not a second code review/, /State/, /`test` line of `\.afk\/config\.md` — passes on the delivered revision/,
    /status on the change alone is not, and neither is the report's own test claim/, /Housekeeping/,
    /`checking` before anything else/, /every decision recorded for it/, /never in a worker's/,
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
  for (const field of ['/afk-master', 'Items:', 'In flight:', 'Order:', 'Sizing:', 'Open decisions:', 'Policy last stated:', 'History:']) {
    assert.ok(prompt.includes(field), `handover prompt field ${field}`);
  }
  assert.match(prose(prompt), /Authority does not travel through the prompt/);
  assert.match(prose(prompt), /adopts a session listed in flight by sending it `MASTER`/);
  assert.match(prose(prompt), /no `handover` row there is no prompt/i);
});

test('R6 and R7: sessions and models are planned first, then each gets a starter prompt', () => {
  const planning = read(ref('planning'));
  assert.match(prose(section(planning, 'Session plan')), /how many sessions the items need before any work starts/);
  assert.deepEqual([...section(planning, 'Model labels').matchAll(/^\| (Frontier|Standard|Economy) \|/gm)].map((m) => m[1]),
    ['Frontier', 'Standard', 'Economy']);
  assert.match(prose(section(planning, 'Model labels')), /only from what the operator stated or the current host lists/);
  assert.match(prose(section(planning, 'Confirming the plan')), /Wait for the operator's confirmation once/);
  const starter = section(read(ref('sessions')), 'Starter prompt');
  for (const field of ['/afk <items>', 'Session:', 'Label:', 'Epic:', 'Master:', 'Model:', 'Scope:', 'Depends on:', 'Policy:', 'Protocol:']) {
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
  const used = new Set([read(ref('acceptance')), read(ref('decisions')), read(ref('handover')), section(read(ref('board')), 'Ending the epic'),
    section(worker, 'Finishing'), section(worker, 'Stopping'), section(worker, 'Authority')]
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
  for (const pattern of [/`complete` only when every row is `done` or `handover`/, /`blocked` or `ready` row never started: it becomes `handover`/,
    /in flight needs the operator's choice/, /`STOP`/, /`state: complete` in the same write as the last row/]) assert.match(ending, pattern);
  assert.deepEqual([...section(read(ref('board')), 'File shape').matchAll(/^\| `(## [^`]+)` \|/gm)].map((m) => m[1]),
    ['## Policy', '## Items', '## Sessions', '## Needs operator', '## Decisions']);
  assert.match(prose(read('AGENTS.md')), /`epics\/<epic-id>\/`, apart from `runs\/`/);
});

test('rule checks fail on an absent section or status', () => {
  assert.throws(() => section('# Board\nbody', 'Status'), /missing instruction section/);
  assert.notDeepEqual(tableKeys('| `blocked` | x |\n| `ready` | y |'), STATUSES);
});
