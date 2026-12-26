#!/usr/bin/env node
// afk-window-check.mjs — asked by the window module, which has no file system
// of its own to read a ledger or a repository with.
//
// Contract: reads JSON from stdin, `{ request, answer }`, or `{ take, answer }`
// with the path of a request file, which it reads and removes; `facts` beside
// them is what the module saw. Writes the decision as JSON: `{ command, args }`
// to run, with `then` where a prompt follows, or `{ keep }` with the reason
// against it, and `request` where it took one. A fault exits 1 with one bounded
// stderr line and no decision.

async function main() {
  const [{ decide, takeRequest }, { readStdin }] = await Promise.all([import('../lib/window-request.mjs'), import('../lib/hook-input.mjs')]);
  const input = JSON.parse(await readStdin());
  const request = input.take === undefined ? input.request : takeRequest(input.take);
  process.stdout.write(`${JSON.stringify({ ...decide(request && { ...request, facts: input.facts }, String(input.answer ?? '')), ...(input.take !== undefined && { request }) })}\n`);
}

main().catch((error) => {
  process.stderr.write(`[afk-window] ${String(error.message).slice(0, 200)}\n`);
  process.exitCode = 1;
});
