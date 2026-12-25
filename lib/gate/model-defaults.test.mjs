import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { buildRegistry, resolveProvider } from '../../skills/afk-agent-relay/lib/providers.mjs';
import { MODEL_DEFAULTS, resolveReviewSelection } from './model-select.mjs';

const READERS = [
  'skills/afk-agent-relay/lib/providers.mjs',
  'skills/afk-deepseek-review/deepseek-gate.mjs',
  'skills/afk-gemini-review/gemini-gate.mjs',
  'skills/afk-glm-review/glm-gate.mjs',
  'skills/afk-mimo-review/mimo-gate.mjs',
];

test('every reviewer family has one default model ID', () => {
  assert.deepEqual(MODEL_DEFAULTS, {
    codex: 'gpt-6.3-astra',
    claude: 'claude-opus-5-5',
    deepseek: 'deepseek-flash',
    gemini: 'gemini-4-argon-high',
    glm: 'glm-5.3',
    mimo: 'mimo-v2.5-pro',
  });
  for (const family of ['codex', 'claude']) {
    assert.equal(resolveReviewSelection({ family, env: {} }).model, MODEL_DEFAULTS[family]);
  }
});

test('the relay resolves the shared defaults', () => {
  const registry = buildRegistry();
  for (const name of ['deepseek', 'mimo']) {
    assert.equal(resolveProvider(registry, name).defaultModel({}), MODEL_DEFAULTS[name]);
  }
});

test('no gate or relay file names a default model of its own', () => {
  for (const file of READERS) {
    const source = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    for (const model of Object.values(MODEL_DEFAULTS)) {
      for (const quote of ["'", '"', '`']) {
        assert.ok(!source.includes(`${quote}${model}${quote}`), `${file} names ${model}`);
      }
    }
  }
});
