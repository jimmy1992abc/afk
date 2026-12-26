// What the window module must do, once for both hosts that run it: the stand-in
// of `node --test` and the engine's own kit of `claude plugin test`. A host
// gives `ask`, `turn`, `prompt`, `command`, `advance`, `end`, `ran`, `said`,
// `submitted`, `facts`, `asking` and what the outside answers in `world`.

const CLEARS = 'afk clears this window in 20 seconds. Send any message to keep it.';
const COMPACTS = 'afk compacts this conversation in 20 seconds. Send any message to stop it.';
const CLEAR = { command: 'clear', args: '' };
const COMPACT = { command: 'compact', args: 'Keep: x.' };
const OWN = { command: 'clear', args: '', then: 'go on' };
const GOES_ON = 'afk clears this window in 20 seconds, and its master goes on from its two files. Send any message to keep it.';
const PERSON = { origin: { kind: 'sdk' } };
const NOTICE = { origin: { kind: 'task-notification' } };

// What the check script answers, with the files and refusals of the stand-in.
export function answerOf({ take, request, answer, facts }, files, world) {
  world.facts = facts;
  const asked = take === undefined ? request : JSON.parse(files.get(take));
  files.delete(take);
  if (answer !== undefined && answer !== 'the answer') throw new Error(`unexpected answer ${answer}`);
  return { ...(world.keep ? { keep: world.keep } : asked), ...(take !== undefined && { request: asked }) };
}

const closes = async (host) => {
  host.ask(CLEAR);
  await host.turn();
};

export const SCENARIOS = {
  'a turn that asked for nothing changes nothing': async (host, is) => {
    await host.turn();
    await host.advance(60);
    is(host.ran, []);
    is(host.said, []);
  },
  'a finished window says so, waits, and clears itself': async (host, is) => {
    await closes(host);
    is(host.said, [CLEARS]);
    await host.advance(19);
    is(host.ran, []);
    await host.advance(1);
    is(host.ran, [CLEAR]);
    is(host.said, [CLEARS]);
  },
  'one process clears itself twice': async (host, is) => {
    await closes(host);
    await host.advance(20);
    await host.end('clear');
    await host.turn({ prompt: PERSON });
    await host.advance(60);
    is(host.ran, [CLEAR]);
    await closes(host);
    await host.advance(20);
    is(host.ran, [CLEAR, CLEAR]);
  },
  'a request counts for one turn': async (host, is) => {
    await closes(host);
    is(host.asking(), false);
    await host.prompt(PERSON);
    await host.turn();
    await host.advance(60);
    is(host.ran, []);
  },
  'a person\'s message keeps the window, and says so once': async (host, is) => {
    await closes(host);
    await host.advance(10);
    await host.turn({ prompt: PERSON });
    await host.turn({ prompt: PERSON });
    await host.advance(60);
    is(host.ran, []);
    is(host.said, [CLEARS, 'afk keeps this window as it is: a message arrived.']);
  },
  'a message of another session keeps it': async (host, is) => {
    for (const kind of ['peer', 'peer-send-message', 'unclassified', 'plugin']) {
      await closes(host);
      await host.turn({ prompt: { origin: { kind } } });
      await host.advance(60);
    }
    is(host.ran, []);
  },
  'a message typed while the closing turn still ran keeps it': async (host, is) => {
    host.ask(CLEAR);
    await host.turn({ during: PERSON });
    await host.advance(60);
    is(host.ran, []);
    is(host.said, ['afk keeps this window as it is: a message arrived.']);
  },
  'the master\'s leave, delivered into the closing turn, does not keep it': async (host, is) => {
    host.ask(CLEAR);
    await host.turn({ during: { origin: { kind: 'peer' } } });
    await host.advance(20);
    is(host.ran, [CLEAR]);
  },
  'a typed command keeps it': async (host, is) => {
    await closes(host);
    await host.command('model');
    await host.advance(60);
    is(host.ran, []);
  },
  'a turn no person started only makes it wait again': async (host, is) => {
    for (const prompt of [NOTICE, { origin: { kind: 'scheduled-trigger' } }, { origin: { kind: 'unclassified' }, isMeta: true }]) {
      host.ran.length = 0;
      await closes(host);
      await host.advance(15);
      await host.turn({ prompt, lasts: 30 });
      is(host.ran, []);
      await host.advance(19);
      is(host.ran, []);
      await host.advance(1);
      is(host.ran, [CLEAR]);
      is(host.said, [CLEARS, CLEARS]);
      host.said.length = 0;
      await host.end('clear');
    }
  },
  'a turn of unknown origin keeps it': async (host, is) => {
    await closes(host);
    await host.turn();
    await host.advance(60);
    is(host.ran, []);
    await closes(host);
    await host.turn({ prompt: NOTICE });
    await host.turn();
    await host.advance(60);
    is(host.ran, []);
  },
  'an interrupted turn keeps it': async (host, is) => {
    await closes(host);
    await host.turn({ prompt: NOTICE, reason: 'aborted' });
    await host.advance(60);
    is(host.ran, []);
    host.ask(CLEAR);
    await host.turn({ reason: 'aborted' });
    await host.advance(60);
    is(host.ran, []);
    is(host.asking(), false);
  },
  'a subagent\'s turn is not this window\'s': async (host, is) => {
    host.ask(CLEAR);
    await host.turn({ agentId: 'a1' });
    is(host.said, []);
    is(host.asking(), true);
    await host.turn();
    await host.turn({ agentId: 'a1' });
    await host.advance(20);
    is(host.ran, [CLEAR]);
  },
  'a draft the host shows keeps it': async (host, is) => {
    await closes(host);
    host.world.draft = 'wait, what about';
    await host.advance(60);
    is(host.ran, []);
    is(host.said.at(-1), 'afk keeps this window as it is: a draft stands in the input box.');
  },
  'what the check refuses is said, at the start and at the end of the wait': async (host, is) => {
    host.world.keep = 'the ledger does not name S12';
    await closes(host);
    is(host.said, ['afk keeps this window as it is: the ledger does not name S12.']);
    host.world.keep = '';
    await closes(host);
    host.world.keep = 'pool-self-clear stands at off';
    await host.advance(60);
    is(host.ran, []);
    is(host.said.at(-1), 'afk keeps this window as it is: pool-self-clear stands at off.');
  },
  'what arrives during the first check keeps it': async (host, is) => {
    for (const [arrive, why] of [
      [() => host.prompt(PERSON), 'a message arrived'],
      [() => host.prompt({ origin: { kind: 'peer' } }), 'a message arrived'],
      [() => host.command('model'), 'a command was typed'],
    ]) {
      host.said.length = 0;
      host.world.onCheck = () => { host.world.onCheck = undefined; return arrive(); };
      await closes(host);
      await host.advance(60);
      is(host.ran, []);
      is(host.said, [`afk keeps this window as it is: ${why}.`]);
    }
  },
  'a notice that arrives during the first check lets its turn run first': async (host, is) => {
    host.world.onCheck = () => { host.world.onCheck = undefined; return host.prompt(NOTICE); };
    await closes(host);
    await host.advance(60);
    is(host.ran, []);
    is(host.said, []);
    await host.turn();
    is(host.said, [CLEARS]);
    await host.advance(20);
    is(host.ran, [CLEAR]);
  },
  'a message that arrives during the last check keeps it': async (host, is) => {
    await closes(host);
    host.world.onCheck = () => host.prompt(PERSON);
    host.world.checkFails = true;
    await host.advance(20);
    is(host.ran, []);
    is(host.said, [CLEARS, 'afk keeps this window as it is: a message arrived.']);
  },
  'a notice that arrives during the last check makes it wait again': async (host, is) => {
    await closes(host);
    host.world.onCheck = () => { host.world.onCheck = undefined; return host.prompt(NOTICE); };
    await host.advance(20);
    is(host.ran, []);
    await host.turn();
    await host.advance(20);
    is(host.ran, [CLEAR]);
  },
  'a refused call leaves the window and is said once': async (host, is) => {
    host.world.refuse = 'no such command';
    await closes(host);
    await host.advance(60);
    is(host.said.length, 2);
    is(/^afk could not run \/clear here \(.+\)\. The window stays as it is\.$/.test(host.said[1]), true);
  },
  'a check that cannot run leaves the window and is said once': async (host, is) => {
    host.world.checkFails = true;
    await closes(host);
    await host.advance(60);
    is(host.asking(), true);
    await host.turn();
    is(host.ran, []);
    is(host.said.length, 1);
    is(/^afk could not check this window \(.+\)\. The window stays as it is\.$/.test(host.said[0]), true);
  },
  'a compaction runs with what to keep': async (host, is) => {
    host.ask(COMPACT);
    await host.turn();
    is(host.said, [COMPACTS]);
    await host.advance(20);
    is(host.ran, [COMPACT]);
  },
  'any turn makes a compaction out of date': async (host, is) => {
    host.ask(COMPACT);
    await host.turn();
    await host.turn({ prompt: NOTICE });
    await host.advance(60);
    is(host.ran, []);
    is(host.said, [COMPACTS]);
  },
  'a master\'s window clears itself, and its next turn starts': async (host, is) => {
    host.ask(OWN);
    await host.turn();
    is(host.said, [GOES_ON]);
    await host.advance(19);
    is([host.ran, host.submitted], [[], []]);
    await host.advance(1);
    is([host.ran, host.submitted], [[CLEAR], ['go on']]);
    is(host.said, [GOES_ON]);
  },
  'no other clear or compaction starts a turn': async (host, is) => {
    await closes(host);
    await host.advance(20);
    host.ask(COMPACT);
    await host.turn();
    await host.advance(20);
    is(host.ran, [CLEAR, COMPACT]);
    is(host.submitted, []);
  },
  'any turn makes a master\'s ask out of date': async (host, is) => {
    for (const prompt of [NOTICE, PERSON, { origin: { kind: 'peer' } }]) {
      host.said.length = 0;
      host.ask(OWN);
      await host.turn();
      await host.turn({ prompt });
      await host.advance(60);
      is([host.ran, host.submitted], [[], []]);
      is(host.said, [GOES_ON, 'afk keeps this window as it is: a message arrived.']);
    }
  },
  'a notice during the first check makes a master\'s ask out of date': async (host, is) => {
    host.world.onCheck = () => { host.world.onCheck = undefined; return host.prompt(NOTICE); };
    host.ask(OWN);
    await host.turn();
    await host.turn();
    await host.advance(60);
    is(host.ran, []);
    is(host.said, ['afk keeps this window as it is: a message arrived.']);
  },
  'a clear that does not run starts no turn': async (host, is) => {
    host.world.refuse = 'no such command';
    host.ask(OWN);
    await host.turn();
    await host.advance(20);
    is(host.submitted, []);
    is(host.said.length, 2);
  },
  'a turn that does not start is said': async (host, is) => {
    host.world.refuseSubmit = 'past a limit';
    host.ask(OWN);
    await host.turn();
    await host.advance(20);
    is(host.ran, [CLEAR]);
    is(/^afk could not start this master again \(.+\)\. Send it any message\.$/.test(host.said.at(-1)), true);
  },
  'the helper and the checks learn when a message came, who wrote it and how much the conversation holds': async (host, is) => {
    host.world.tokens = 1000;
    await host.advance(10);
    await host.turn({ prompt: PERSON });
    const { tokens, arrivedAt, spokeAt } = host.facts();
    is([tokens, arrivedAt], [1000, spokeAt]);
    await host.advance(5);
    host.world.tokens = 2000;
    await host.turn({ prompt: NOTICE });
    is(host.facts(), { tokens: 2000, arrivedAt: arrivedAt + 5000, spokeAt });
    await host.advance(5);
    await host.turn({ during: { origin: { kind: 'peer' } }, lasts: 1 });
    is(host.facts(), { tokens: 2000, arrivedAt: arrivedAt + 10000, spokeAt });
    host.ask(OWN);
    await host.turn();
    is(host.world.facts, host.facts());
    await host.end('clear');
    is(host.facts().tokens, undefined);
  },
  'a person counts from the start, by a typed command, and never by a call of a plugin': async (host, is) => {
    const { spokeAt } = host.facts();
    is(Number.isFinite(spokeAt), true);
    await host.advance(10);
    await host.command('model');
    is(host.facts(), { spokeAt: spokeAt + 10000 });
    await host.advance(10);
    await host.command('model', { kind: 'plugin', name: 'p' });
    is(host.facts(), { spokeAt: spokeAt + 10000 });
  },
  'a window that ends drops the wait': async (host, is) => {
    await closes(host);
    await host.end('clear');
    await host.advance(60);
    is(host.ran, []);
    host.ask(CLEAR);
    await host.end('clear');
    is(host.asking(), false);
  },
};
