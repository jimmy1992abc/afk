import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { readConfigSectionValue } from '../lib/config.mjs';
import { readInstruction as read, section, assertRoute, localLinks, checkInstructionLink } from './instruction-test-helpers.mjs';

const ECONOMY = 'skills/afk/references/economy.md';
const prose = (text) => text.replace(/\*\*/g, '').replace(/\s+/g, ' ');
const part = (heading) => prose(section(read(ECONOMY), heading));
const all = (text, patterns) => { for (const pattern of patterns) assert.match(text, pattern); };

// What economy may never trim, named the way the never-trimmed list names it.
const NEVER = ['internal review', 'external role', 'full suite', 'project gate', 'remote check', 'mandatory', 'complete logs', 'acceptance'];

test('a new config writes economy on, and the reference resolves absent, blank and unknown values to on', () => {
  const template = fileURLToPath(new URL('../templates/afk-config.example.md', import.meta.url));
  assert.equal(readConfigSectionValue(template, 'economy', 'economy'), 'on');
  all(part('Resolving the mode'), [/`## economy` → `economy:`/, /absent or blank, it is `on`/,
    /`off` turns it off/, /Any other value is a configuration error: report it once and read it as `on`/,
    /value and its source \(`config` or `default`\)/]);
});

test('the worker trims exactly the five optional kinds the issue lists', () => {
  all(part('Worker'), [
    /Critic rounds\. A design debate and the implementation self-review run one round, then one narrow re-check of that round's repairs\. A further round runs only when the re-check raises a supported P1 or leaves one open/,
    /The re-check gives each finding the round repaired a disposition: Fixed when it is closed; otherwise a P1 stays open, which means another round, and a P2 or minor is Deferred with its reason/,
    /the debate ends when no finding is untriaged or contested, no supported P1 is open and no claim the design depends on is unverified; a contested finding is first settled by the focused verification \[review convergence\]\(review-convergence\.md#finding-admission\) requires\. A P2 or minor the re-check raises is Deferred with its reason/,
    /Optional extras\. No extra history dump.*no mutation set beyond the changed functions.*no re-run of a replay or comparison whose code under test has not changed.*no re-run of a failing-first test nobody asked for/,
    /Reports\. A status to the master or the operator is at most five lines\. A test result is one line: the counts, the log locator and the next step\. A stage report to the master lists only findings, decisions asked and deviations, and never restates the message it answers\. A child stage's return keeps every field \[delegation\]\(delegation\.md#child-return-and-driver-adoption\) and \[stage output\]\(output\.md\) require/,
    /Subagents\. Search and mechanical work run on the economy tier, a reviewer or critic on the standard tier, and the frontier tier only for design and risky implementation/,
    /A reviewer of a design-heavy or high-blast-radius change keeps its stage's own model line/,
    /Reading\. No re-read of a file to verify an edit the tool already confirmed; a log is read as its counts and failing lines/,
  ]);
});

test('the master trims exactly the four optional kinds the issue lists', () => {
  all(part('Master'), [
    /Archive the board once `board\.md` passes about 40 KB/,
    /One post a turn, holding only open rows, and board writes batched to one a turn, save the `checking` write a verification makes first\. The board file still keeps every row/,
    /No stall check while a session is in a long step it announced, until the time it stated has passed\. Its check time is the later of that time and its stall time, and the one wakeup goes to the earliest check time across sessions, so every check still comes/,
    /Read a diff by its counts, hashes and hunk headers, and a log by its counts and failing lines; read a full diff only where the project's rules require an elevated review of the surface it touches\./,
  ]);
});

test('every required gate is named as never trimmed, and no trimmed step names one', () => {
  const never = part('What it never trims');
  for (const name of NEVER) assert.ok(never.includes(name), `never-trimmed list names: ${name}`);
  all(never, [/A supported P1 is never left open by a trimmed round/,
    /the internal review, whose model tier is the only thing economy changes in it/,
    /the master's acceptance steps: the criteria, the per-head review reads, the state and check reading, its own suite run on the delivered revision, the project gates and the housekeeping/,
    /never takes a worker's reported counts in place of its own reading/]);
  for (const heading of ['Worker', 'Master']) {
    const trimmed = part(heading).toLowerCase();
    for (const name of NEVER) assert.ok(!trimmed.includes(name), `${heading} must not trim: ${name}`);
  }
});

test('every consumer routes to the one economy reference', () => {
  const routes = [
    ['skills/afk/SKILL.md', 'references/economy.md'],
    ['skills/afk/references/kickoff.md', 'economy.md#resolving-the-mode'],
    ['skills/afk/SKILL.md', 'references/economy.md#worker'],
    ['skills/afk/references/design-review.md', 'economy.md#worker'],
    ['skills/afk-internal-review/SKILL.md', '../afk/references/economy.md#worker'],
    ['skills/afk-implementation-pilot/SKILL.md', '../afk/references/economy.md#worker'],
    ['skills/afk-master/SKILL.md', '../afk/references/economy.md'],
    ['skills/afk/references/economy.md', '../../afk-master/references/planning.md#model-labels'],
    ['skills/afk-master/references/worker.md', '../../afk/references/economy.md#worker'],
    ['skills/afk-master/references/board.md', '../../afk/references/economy.md#master'],
    ['skills/afk-master/references/sessions.md', '../../afk/references/economy.md#master'],
    ['skills/afk-master/references/acceptance.md', '../../afk/references/economy.md#master'],
  ];
  for (const [source, target] of routes) {
    assertRoute(read(source), target);
    checkInstructionLink(source, target);
  }
  for (const target of localLinks(read(ECONOMY))) checkInstructionLink(ECONOMY, target);
});

test('the master routes that a trim changes defer to it where they meet', () => {
  const master = (name, heading) => prose(section(read(`skills/afk-master/references/${name}.md`), heading));
  assert.match(master('sessions', 'A silent session'), /record that time in its row's note; its check time is the later of that time and its stall time/);
  assert.match(master('sessions', 'A silent session'), /a session in a long step it announced, with the time it stated, as \[worker\]\(worker\.md#reporting\) lists that notice/);
  assert.match(master('worker', 'Reporting'), /with economy on, a step you expect to keep you silent past the stall interval — a full suite, an external review — in one line: the step and the UTC time you expect it to end/);
  assert.match(part('Worker'), /A long step's notice is one line besides these: the step and the UTC time it is expected to end, as \[worker\]\(\.\.\/\.\.\/afk-master\/references\/worker\.md#reporting\) lists it, so the master's stall check waits/);
  assert.match(master('sessions', 'A silent session'), /set one for the earliest check time across the live sessions — each one's `last heard` plus the stall interval, or the later time economy sets below/);
  assert.match(master('board', 'Posting the board'), /the full list at the four points above, save a session finishing with economy on, which gets the live-work post/);
  assert.match(master('acceptance', 'Outcome'), /that turn's post is the full list, or the live-work post with economy on/);
  assert.match(master('board', 'Archiving the board'), /about 40 KB with economy on/);
});

test('kickoff restates economy, the debate names its economy exit, and quality calls it an operator setting', () => {
  assert.match(prose(read('skills/afk/references/kickoff.md')), /Resolve the economy mode \(\[economy\]\(economy\.md#resolving-the-mode\)\) and record it with its source.*the economy mode with its source \(`config` \/ `default`\)/);
  assert.match(prose(section(read('skills/afk/references/design-review.md'), 'Adversarial debate')),
    /With economy on, the narrow re-check that \[economy mode\]\(economy\.md#worker\) defines ends the debate once no finding is untriaged or contested, no supported P1 is open and no claim the design depends on is unverified, and it has given each finding the round repaired a disposition: Fixed when closed, and a P2 or minor it does not close Deferred with its reason\. A P2 or minor it raises is Deferred with its reason; a supported P1 it raises or leaves open means another round.*had a clean round, or, with economy on, that economy exit\?/);
  assert.match(prose(section(read('skills/afk/SKILL.md'), 'Quality and proportionality')),
    /Economy mode is such an operator setting: it trims only the optional work its reference names, never a required gate/);
  assert.match(prose(read('skills/afk-internal-review/SKILL.md')), /With economy on, the standard tier/);
});
