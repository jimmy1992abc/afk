// A continuous master at a quiet point, in real files, for every test of what
// may clear its window.

import { mkdirSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const WRITTEN = new Date('2026-12-26T09:50:00Z');
export const FACTS = { tokens: 210_000, arrivedAt: Date.parse('2026-12-26T09:49:00Z'), spokeAt: Date.parse('2026-12-26T09:20:00Z') };
export const JOBS = {
  background_tasks: [{ id: 'b1', type: 'shell', status: 'running', description: 'the watcher', command: 'node pool.mjs watch e1' }],
  session_crons: [{ id: 'c1', schedule: '30 12 26 12 *', recurring: false, prompt: 'stall check' }],
};
export const STATE = `# Now

epic-id: e1
master: Master [aa]
window: pid:77
updated: 2026-12-26T09:50:00Z
pending: none

## Wakeups

| When | What | Job |
| --- | --- | --- |
| standing | the watcher | \`b1\` |
| 2026-12-26 12:30Z | stall check | cron c1 |

## Pool

| Window | Address | Model | Key | State |
| --- | --- | --- | --- | --- |
| w1 | a | m | pid:1 | busy S12 |

## Sessions

| Session | Window | Items | Run | State |
| --- | --- | --- | --- | --- |
| S12 | w1 | #5 | r1 | working |

## Needs operator

- Which order do the two fixes land in? a. the parser first (recommended); b. the reader first.
- Told, no answer needed: the report has a new name.
`;
const GRANT = 'the operator, 2026-12-26 09:00 UTC: this master clears its own window';
export const CONFIG = `## standing\nmaster-self-clear: on\nmaster-self-clear-grant: ${GRANT}\n`;

export function quietMaster(root, { config = CONFIG, state = STATE, guide = 'merge-word: none\n', board = 'active', writtenAt = WRITTEN } = {}) {
  const afkDir = join(root, '.afk');
  mkdirSync(join(afkDir, 'master'), { recursive: true });
  mkdirSync(join(afkDir, 'epics', 'e1', 'pool'), { recursive: true });
  writeFileSync(join(afkDir, 'config.md'), config);
  writeFileSync(join(afkDir, 'epics', 'e1', 'board.md'), `epic-id: e1\nstate: ${board}\nmaster: Master [aa]\n`);
  if (guide) writeFileSync(join(afkDir, 'master', 'guide.md'), guide);
  const now = join(afkDir, 'master', 'now.md');
  writeFileSync(now, state);
  utimesSync(now, writtenAt, writtenAt);
  return { afkDir, now, request: { command: 'clear', afkDir, session: 'master', window: 'pid:77', facts: FACTS } };
}
