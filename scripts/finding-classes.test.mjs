// Presence pins on prose an agent follows: they fail when a load-bearing
// sentence is lost, and prove nothing about a run that reads it.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { readConfigSectionValue } from '../lib/config.mjs';
import { readInstruction as read, section, assertRoute, checkInstructionLink, localLinks } from './instruction-test-helpers.mjs';

const CONVERGENCE = 'skills/afk/references/review-convergence.md';
const prose = (text) => text.replace(/\*\*/g, '').replace(/\s+/g, ' ');
const part = (path, heading) => prose(section(read(path), heading));
const all = (text, patterns) => { for (const pattern of patterns) assert.match(text, pattern); };
const classes = section(read(CONVERGENCE), 'Finding classes');

test('a new config writes the classes on; blank reads as on and a wrong value as off', () => {
  const template = fileURLToPath(new URL('../templates/afk-config.example.md', import.meta.url));
  assert.equal(readConfigSectionValue(template, 'review', 'finding-classes'), 'on');
  all(prose(classes), [/`## review` → `finding-classes`/, /absent or blank is `on`/, /`off` keeps the rules of 1\.5\.0/,
    /Any other value is a config error: report it once and read it as `off`, the side that repairs more\. Record the value and its source; a run under way that recorded none keeps `off`/]);
  assertRoute(read('skills/afk/references/kickoff.md'), 'review-convergence.md#finding-classes');
});

test('the four classes stand in order, each with its action and its disposition', () => {
  const rows = classes.split('\n').filter((line) => /^\| [A-D] \|/.test(line));
  assert.deepEqual(rows.map((row) => row[2]), ['A', 'B', 'C', 'D']);
  all(rows[0], [/data or money lost, a secret or private data exposed, production down/, /instruction file may set its own test/, /Repaired/, /P1; closes as Fixed/]);
  all(rows[1], [/It has happened, or one ordinary condition of normal use triggers it/, /Repaired/, /P1; closes as Fixed/]);
  all(rows[2], [/with no design decision/, /same batch/, /P2 or minor; closes as Fixed/]);
  all(rows[3], [/Recorded; no Issue, no code/, /P2 or minor; closes as Deferred/]);
  assert.match(prose(classes), /one class before any work on it, in one line: the trigger, the result, the reason/);
});

test('a defect the change creates against its own contract is never D', () => {
  all(prose(classes), [/breaks an item of its frozen contract, or loosens a hard rule of the project's instruction file or `## invariants`, is never D: it is a C where one fits, else a B/,
    /An A or a B that the change neither causes nor worsens is a follow-up: close it here as Deferred, out of scope, which bars no merge/,
    /Another protection lowers a class only when it does not depend on what fails/]);
  all(part(CONVERGENCE, 'Finding admission'), [/A P1 of the change cannot be deferred/,
    /unless it is an A or a B of this change, record the finding Deferred/]);
});

test('a D has one place, no folder is created, and a record closes a repeat until its event happens', () => {
  all(prose(classes), [/folder `## review` → `known-risks` names, else in `docs\/known-risks\/` where the project has it\. With neither, it is one line in the PR body, or in the final report where there is no PR/,
    /Never create the folder unasked/, /one log line or alert, the only code a D gets\. A weakness an attacker could use goes to the operator, never into a public file or PR/,
    /same trigger and result closes the finding as Deferred by citing it\. Once its event happens, the risk is B/]);
});

test('a kept verdict covers C fixes and D records alone, and every narrowed sentence points to it', () => {
  all(part(CONVERGENCE, 'A kept verdict'), [/adds only C fixes and D records, a D's log line or alert included, to a reviewed head on the same merge-base/,
    /still runs the full suite/, /behaviour the project's rules guard keeps no verdict/, /With the classes off no verdict is kept/]);
  for (const [path, narrowed] of [
    [CONVERGENCE, [/no content change beyond C fixes that \[keep\]/, /re-review the fixed revision, unless the verdict is \[kept\]/,
      /the same `HEAD`, or one whose verdict is \[kept\]/, /A later-role content change that keeps no verdict invalidates/,
      /valid current-revision or \[kept\]\([^)]+\) reviews/]],
    ['skills/afk/references/publication.md', [/content fix restarts ordered roles, unless their verdicts are \[kept\]/,
      /invalidates affected review stamps in the same way/, /clean current-revision or \[kept\]\([^)]+\) reviews/]],
    ['skills/afk/references/external-review.md', [/cover the same final revision, or be \[kept\]/, /invalidates every stamp that is not \[kept\]/]],
    ['skills/afk/references/review-evidence.md', [/A \[kept verdict\]\([^)]+\) reads as a changed target here/]],
    ['skills/afk/references/economy.md', [/or where a \[kept verdict\]\([^)]+\) rests on it/]],
    ['skills/afk-internal-review/SKILL.md', [/clean on the same `HEAD` or a \[kept verdict's\]/]],
    ['skills/afk-master/references/acceptance.md', [/save a \[kept verdict\]\([^)]+\) once you have read the diff between the two heads/]],
  ]) {
    const text = read(path);
    all(prose(text), narrowed);
    for (const target of localLinks(text).filter((link) => link.endsWith('#a-kept-verdict'))) checkInstructionLink(path, target);
  }
});

test('the default allowance is one batch a stage, and the roles run again only after an A or a B', () => {
  all(part(CONVERGENCE, 'Review-cycle allowance'), [
    /one internal review with one repair batch and a narrow re-check of that batch, repeated only while an A or a B is open; then one pass of each configured external role with one repair batch for its findings/,
    /After a repair batch the roles run again, from the outer one, only if it fixed an A or a B; a verdict void for another reason, such as a moved merge-base or a changed profile, is asked for again and spends no batch/,
    /once its batch is spent has exhausted the allowance/,
    /A batch of C fixes alone is no cycle and spends no batch/,
    /a red suite, a failed check or project gate or a `rework`, end at the \[root-cause checkpoint\]/,
    /An explicit allowance is shared across design, self-review and internal\/external roles\. Every allowance, a role's spent batch included, survives provider changes/,
    /`max-fix-cycles` in `\.afk\/config\.md`, else the default above, as for a blank value/]);
  assert.match(part('skills/afk/references/publication.md', 'Merge bar'), /on, a recorded D bars nothing\. With them off, a deferred structural P2/);
  assert.match(part('skills/afk-master/references/acceptance.md', 'Which report ends a session'), /a recorded D or an out-of-scope follow-up is no such finding/);
});

test('only an A or a B becomes a follow-up, and repairs take one session at a time', () => {
  assert.match(part('skills/afk-master/references/handover.md', 'The holding list'), /only an A or a B is a follow-up here: a C belongs in the change that found it, and a D in its record, unless the operator's approval names them too/);
  assert.match(part('skills/afk-master/references/planning.md', 'Session plan'), /no slot is kept for held follow-ups: they take at most one session at a time, the repair session, an A before a B/);
  assert.match(part('skills/afk-master/references/worker.md', 'Reporting'), /on, only an A or a B, named as such/);
});

test('an old issue is checked first, an issue closes with its PR, and one reading precedes the external roles', () => {
  assert.match(part('skills/afk-spec-planner/SKILL.md', '1 — Read the issue'), /before the project's last change of direction, or more than about a month ago.*keep its spirit and direction and design it anew.*a change of scope, or of an acceptance criterion the operator wrote, is still theirs to approve/);
  checkInstructionLink('skills/afk-master/references/planning.md', '../../afk-spec-planner/SKILL.md#1--read-the-issue');
  assert.match(prose(read('skills/afk/references/publication.md')), /An Issue closes with the PR that does all of it.*A check still owed after the merge stands in the PR body and keeps no Issue open/);
  assert.match(prose(read('skills/afk/SKILL.md')), /One reading before the external roles: read the whole diff once.*Put every fix in one push/);
});

test('the master settles small design questions as its own judgment, and no major change', () => {
  const major = /a limit, the direction or a ruling of the operator, or sets? behaviour they have not decided/;
  assert.match(part('skills/afk-master/references/decisions.md', 'Before briefing'), major);
  assert.match(part('skills/afk-master/references/worker.md', 'Authority'), major);
  assert.match(part('skills/afk-master/references/decisions.md', 'Before briefing'), /Label the answer as your own judgment, record it, and tell the operator in one line afterwards/);
  assert.match(part('skills/afk-master/references/decisions.md', 'Before briefing'), /stop conditions route to the operator, a small design question aside/);
  assertRoute(read('skills/afk-master/SKILL.md'), 'references/decisions.md#before-briefing');
});
