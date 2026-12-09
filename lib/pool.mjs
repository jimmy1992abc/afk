// Window-pool primitives shared by the clear hook and the master's pool helper:
// the window key, which epics keep a pool, and the clear-marker format.

import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const POOL_DIR = 'pool';
export const CLEARED_DIR = 'cleared';
const MARKER_RE = /^\d{8}T\d{6}Z-[A-Za-z0-9_-]+\.json$/;

// The host process outlives /clear, so its id names the window across sessions.
export function windowKey(env = process.env) {
  const pid = String(env.CLAUDE_PID ?? '').trim();
  return /^\d+$/.test(pid) ? `pid:${pid}` : '';
}

export function isActiveBoard(text) {
  const header = String(text).replace(/\r\n/g, '\n').split(/^## /m)[0];
  return /^state:\s*active\s*$/m.test(header);
}

export function activePoolDirs(afkDir) {
  const epics = join(afkDir, 'epics');
  if (!existsSync(epics)) return [];
  const dirs = [];
  for (const entry of readdirSync(epics, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const epic = join(epics, entry.name);
    const pool = join(epic, POOL_DIR);
    const board = join(epic, 'board.md');
    if (existsSync(pool) && existsSync(board) && isActiveBoard(readFileSync(board, 'utf8'))) dirs.push(pool);
  }
  return dirs.sort();
}

const stamp = (now) => now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const safeId = (value) => String(value ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);

// Written under a dot-name and renamed, so a reader never sees a partial marker.
export function writeClearMarker(poolDir, { now = new Date(), sessionId = '', window = '', cwd = '' } = {}) {
  const dir = join(poolDir, CLEARED_DIR);
  mkdirSync(dir, { recursive: true });
  const session = safeId(sessionId);
  const name = `${stamp(now)}-${session.slice(0, 8) || 'none'}-${randomBytes(3).toString('hex')}.json`;
  const body = JSON.stringify({ event: 'clear', clearedAt: now.toISOString(), window: window || null, sessionId: session, cwd: String(cwd) });
  const temp = join(dir, `.${name}`);
  writeFileSync(temp, `${body}\n`, 'utf8');
  renameSync(temp, join(dir, name));
  return join(dir, name);
}

// null: the pool directory is gone. An unreadable marker is listed with its error.
export function listClearMarkers(poolDir) {
  if (!existsSync(poolDir)) return null;
  const dir = join(poolDir, CLEARED_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => MARKER_RE.test(name)).sort().map((file) => {
    const path = join(dir, file);
    try {
      const data = JSON.parse(readFileSync(path, 'utf8'));
      if (data?.event !== 'clear' || typeof data.clearedAt !== 'string') throw new Error('not a clear marker');
      return { file, path, clearedAt: data.clearedAt, window: data.window || null, sessionId: data.sessionId || '' };
    } catch (error) {
      return { file, path, error: `unreadable marker (${error.message})` };
    }
  });
}
