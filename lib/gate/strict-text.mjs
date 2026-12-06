// Everything shown to a reviewer as authoritative must be the exact text: a
// lenient decode replaces undecodable bytes, and the reviewer then judges
// content that does not exist.

import { spawnSync } from 'node:child_process';
import { readFileSync, readSync } from 'node:fs';

import { readConfinedUtf8File } from './file-boundary.mjs';

export const NOT_UTF8 = 'is not valid UTF-8, so it cannot be shown without altering it';

export const strictUtf8 = (bytes) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);

/** A `spawnImpl` for git that turns undecodable output into a failed command. */
export const strictGit = (command, args, options) => {
  const res = spawnSync(command, args, { ...options, encoding: 'buffer' });
  const stderr = res.stderr ? res.stderr.toString('utf8') : '';
  try {
    return { ...res, stdout: res.stdout ? strictUtf8(res.stdout) : '', stderr };
  } catch {
    return { ...res, stdout: '', stderr: `git output ${NOT_UTF8}`, status: res.status === 0 ? 1 : res.status };
  }
};

/** The bytes of a file git does not track yet, confined to the worktree. */
export function readNewFile(path, { root, approve } = {}) {
  return readConfinedUtf8File(path, { root, approve, readImpl: (fd) => readFileSync(fd) });
}

// Fixed-size chunks, so validating a file never holds the whole of it.
const decodes = (fd) => {
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const chunk = Buffer.alloc(64 * 1024);
  let length;
  try {
    do {
      length = readSync(fd, chunk, 0, chunk.length, null);
      decoder.decode(chunk.subarray(0, length), { stream: length > 0 });
    } while (length > 0);
    return true;
  } catch (error) {
    if (error instanceof TypeError) return false;
    throw error;
  }
};

/** Like `readNewFile`, with `content` saying only whether the file decodes. */
export function checkNewFile(path, { root } = {}) {
  return readConfinedUtf8File(path, { root, readImpl: decodes });
}
