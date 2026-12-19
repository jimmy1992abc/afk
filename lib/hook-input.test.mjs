import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { readStdin } from './hook-input.mjs';

test('a character split across chunks is decoded whole', async () => {
  const bytes = Buffer.from(JSON.stringify({ last_assistant_message: 'S7 調整 — is finalised.' }));
  for (const lead of [0xe8, 0xe2]) {
    const cut = bytes.indexOf(lead) + 1;
    const stream = Readable.from([bytes.subarray(0, cut), bytes.subarray(cut)]);
    assert.equal(await readStdin(stream), bytes.toString('utf8'));
  }
});

test('string chunks and an empty stream', async () => {
  assert.equal(await readStdin(Readable.from(['{"a":', '1}'])), '{"a":1}');
  assert.equal(await readStdin(Readable.from([])), '');
});

test('a real piped stdin written in two parts, split inside a character, is decoded whole', async () => {
  const bytes = Buffer.from(JSON.stringify({ last_assistant_message: 'S7 調整 is finalised.' }));
  const cut = bytes.indexOf(0xe8) + 1;
  const reader = fileURLToPath(new URL('./hook-input.mjs', import.meta.url));
  const child = spawn(process.execPath, ['--input-type=module', '-e',
    `import { readStdin } from ${JSON.stringify(reader)}; process.stdout.write(await readStdin());`]);
  let out = '';
  child.stdout.setEncoding('utf8').on('data', (chunk) => { out += chunk; });
  const exited = new Promise((resolve) => child.on('close', resolve));
  child.stdin.write(bytes.subarray(0, cut));
  await new Promise((resolve) => setTimeout(resolve, 100));
  child.stdin.end(bytes.subarray(cut));
  assert.equal(await exited, 0);
  assert.equal(out, bytes.toString('utf8'));
});
