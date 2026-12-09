import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import {
  CLEARED_DIR, POOL_DIR, activePoolDirs, isActiveBoard, listClearMarkers, windowKey, writeClearMarker,
} from './pool.mjs';

const board = (state) => `# Board\n\nepic-id: e\nstate: ${state}\nmaster: m\n\n## Policy\n\nstate: active\n`;

function afkWith(epics) {
  const afk = join(mkdtempSync(join(tmpdir(), 'pool-lib-')), '.afk');
  for (const [id, { state, pool }] of Object.entries(epics)) {
    const dir = join(afk, 'epics', id);
    mkdirSync(dir, { recursive: true });
    if (state) writeFileSync(join(dir, 'board.md'), board(state));
    if (pool) mkdirSync(join(dir, POOL_DIR, CLEARED_DIR), { recursive: true });
  }
  return afk;
}

test('the window key names the host process and nothing else', () => {
  assert.equal(windowKey({ CLAUDE_PID: '2608' }), 'pid:2608');
  assert.equal(windowKey({ CLAUDE_PID: ' 2608 ' }), 'pid:2608');
  for (const env of [{}, { CLAUDE_PID: '' }, { CLAUDE_PID: 'abc' }, { CLAUDE_PID: '12;rm' }, { CLAUDE_PID: '-1' }]) {
    assert.equal(windowKey(env), '', JSON.stringify(env));
  }
});

test('only the header state decides whether a board is active', () => {
  assert.equal(isActiveBoard(board('active')), true);
  assert.equal(isActiveBoard(board('complete')), false);
  assert.equal(isActiveBoard('# Board\n\n## Policy\n\nstate: active\n'), false, 'a state line below the header does not count');
  assert.equal(isActiveBoard('state: active\r\nmaster: m\r\n'), true, 'CRLF boards');
  assert.equal(isActiveBoard(''), false);
});

test('a pool counts only for an active board that keeps a pool directory', () => {
  const afk = afkWith({
    live: { state: 'active', pool: true },
    done: { state: 'complete', pool: true },
    plain: { state: 'active', pool: false },
    noboard: { state: '', pool: true },
  });
  try {
    assert.deepEqual(activePoolDirs(afk), [join(afk, 'epics', 'live', POOL_DIR)]);
    assert.deepEqual(activePoolDirs(join(afk, 'missing')), []);
  } finally {
    rmSync(join(afk, '..'), { recursive: true, force: true });
  }
});

test('a marker round-trips through the lister, oldest first, and leaves no partial file', () => {
  const afk = afkWith({ live: { state: 'active', pool: true } });
  const pool = join(afk, 'epics', 'live', POOL_DIR);
  try {
    const later = writeClearMarker(pool, { now: new Date('2026-12-09T10:00:00Z'), sessionId: 'b', window: '', cwd: '/w' });
    const first = writeClearMarker(pool, { now: new Date('2026-12-09T09:00:00Z'), sessionId: 'a/../x', window: 'pid:1', cwd: '/w' });
    assert.ok(later.endsWith('.json') && first.endsWith('.json'));
    assert.deepEqual(readdirSync(join(pool, CLEARED_DIR)).filter((name) => name.startsWith('.')), [], 'no temp file left');
    const markers = listClearMarkers(pool);
    assert.deepEqual(markers.map(({ clearedAt, window, sessionId }) => ({ clearedAt, window, sessionId })), [
      { clearedAt: '2026-12-09T09:00:00.000Z', window: 'pid:1', sessionId: 'ax' },
      { clearedAt: '2026-12-09T10:00:00.000Z', window: null, sessionId: 'b' },
    ]);
  } finally {
    rmSync(join(afk, '..'), { recursive: true, force: true });
  }
});

test('two clears in the same second keep two markers', () => {
  const afk = afkWith({ live: { state: 'active', pool: true } });
  const pool = join(afk, 'epics', 'live', POOL_DIR);
  try {
    const now = new Date('2026-12-09T09:00:00Z');
    writeClearMarker(pool, { now, sessionId: 'same', window: 'pid:1' });
    writeClearMarker(pool, { now, sessionId: 'same', window: 'pid:2' });
    assert.deepEqual(listClearMarkers(pool).map((m) => m.window).sort(), ['pid:1', 'pid:2']);
  } finally {
    rmSync(join(afk, '..'), { recursive: true, force: true });
  }
});

test('an unreadable marker is reported, never skipped', () => {
  const afk = afkWith({ live: { state: 'active', pool: true } });
  const pool = join(afk, 'epics', 'live', POOL_DIR);
  try {
    writeFileSync(join(pool, CLEARED_DIR, '20261209T090000Z-bad.json'), '{not json');
    writeFileSync(join(pool, CLEARED_DIR, '.20261209T090001Z-tmp.json'), '{}');
    writeFileSync(join(pool, CLEARED_DIR, 'notes.txt'), 'ignored: not a marker name');
    const markers = listClearMarkers(pool);
    assert.equal(markers.length, 1);
    assert.equal(markers[0].file, '20261209T090000Z-bad.json');
    assert.match(markers[0].error, /unreadable/);
  } finally {
    rmSync(join(afk, '..'), { recursive: true, force: true });
  }
});

test('listing a pool without a cleared directory is empty, and a missing pool is null', () => {
  const afk = afkWith({ live: { state: 'active', pool: false } });
  const pool = join(afk, 'epics', 'live', POOL_DIR);
  try {
    assert.equal(listClearMarkers(pool), null);
    mkdirSync(pool);
    assert.deepEqual(listClearMarkers(pool), []);
  } finally {
    rmSync(join(afk, '..'), { recursive: true, force: true });
  }
});
