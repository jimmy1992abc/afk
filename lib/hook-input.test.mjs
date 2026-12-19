import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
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
