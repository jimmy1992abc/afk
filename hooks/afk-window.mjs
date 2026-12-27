// The window module: after a turn in which a session asked for it with
// `pool.mjs self-clear` or `self-compact`, it says so in the window, waits, and
// then runs /clear or /compact there. After a master's own clear it starts the
// next turn. Whatever makes the ask out of date keeps the window as it is.
//
// The host gives this file no Node: what must be read from disk is asked of
// afk-window-check.mjs. An event name a build does not know makes that build
// refuse the whole module, so it uses only names that builds have long had; the
// calls it makes may be missing, and then the window stays as it is.

const WAIT_SECONDS = 20
const NO_PERSON = ['task-notification', 'scheduled-trigger']
const OTHER_SESSION = ['peer', 'peer-send-message']
const ARRIVED = 'a message arrived'

let waiting // { command, args, then, request, answer, timer }
let spokenIn // the turn that a message of a person went into
let stirred // why the window is not as the last turn left it, also while no wait stands yet
let noticed // a turn that no person started is on its way or runs
let broken // the check cannot run in this session: said once, then left alone
const facts = {} // { tokens, arrivedAt, spokeAt } of this conversation, for the checks and for the helper

const isNotice = e => NO_PERSON.includes(e.origin.kind) || (e.origin.kind === 'unclassified' && e.isMeta === true)
const isPerson = e => !isNotice(e) && !OTHER_SESSION.includes(e.origin.kind) && e.origin.kind !== 'plugin'
// Any later turn makes these out of date: what they rest on may have changed.
const isDated = ask => ask.command === 'compact' || ask.then !== undefined
const textOf = error => String(error instanceof Error ? error.message : error).split('\n')[0].slice(0, 200)

function keep($, why) {
  const held = waiting
  waiting = undefined
  held?.timer?.cancel()
  // A compaction is only a convenience of the wait it was asked for.
  if (held?.command !== 'compact') $.ui.log(`afk keeps this window as it is: ${why}.`)
}

function stir($, why) {
  stirred = why
  if (waiting) keep($, why)
}

// What it does not tell counts against a master's ask; nothing else needs it.
async function share($, news) {
  try {
    Object.assign(facts, await news())
    await $.env.set('AFK_WINDOW_FACTS', JSON.stringify(facts))
  } catch {
    // An older build lacks a call.
  }
}

const arrival = ($, spoken) => share($, async () => {
  const now = await $.clock.now()
  return { arrivedAt: now, ...(spoken && { spokeAt: now }) }
})

// `input` is `{ take, answer }` for a new ask, `{ request, answer }` for the
// one that waited, `{ take }` to drop an ask.
async function check($, input) {
  const { exitCode, stdout, stderr } = await $.process.run(['node', `${$.plugin.root}/hooks/afk-window-check.mjs`], {
    stdin: JSON.stringify({ ...input, facts }),
    env: await $.process.hookEnv(),
  })
  if (exitCode !== 0) throw new Error(stderr.trim() || `exit ${exitCode}`)
  return JSON.parse(stdout)
}

function failed($, error) {
  waiting?.timer?.cancel()
  waiting = undefined
  broken = true
  $.ui.log(`afk could not check this window (${textOf(error)}). The window stays as it is.`)
}

// Said again after each turn that restarts the wait: that turn may have brought
// news a person wants to answer.
function wait($) {
  waiting.timer?.cancel()
  const goesOn = waiting.then === undefined ? '' : ', and its master goes on from its two files'
  $.ui.log(waiting.command === 'clear'
    ? `afk clears this window in ${WAIT_SECONDS} seconds${goesOn}. Send any message to keep it.`
    : `afk compacts this conversation in ${WAIT_SECONDS} seconds. Send any message to stop it.`)
  waiting.timer = $.clock.after(WAIT_SECONDS * 1000, () => void act($))
}

// Empty also where the host has no box to read, as in an editor extension.
async function draftOf($) {
  try {
    return (await $.prompt.read()).text
  } catch {
    return ''
  }
}

async function act($) {
  const held = waiting
  const timer = held?.timer
  // What arrives during a call below has kept the window, or made it wait again.
  const passed = () => !timer || waiting !== held || held.timer !== timer
  if (passed()) return
  const draft = await draftOf($)
  if (passed()) return
  if (draft.trim()) return keep($, 'a draft stands in the input box')
  try {
    const verdict = await check($, { request: held.request, answer: held.answer })
    if (passed()) return
    if (verdict.keep) return keep($, verdict.keep)
  } catch (error) {
    return passed() ? undefined : failed($, error)
  }
  waiting = undefined
  try {
    await $.command.run({ command: held.command, args: held.args })
  } catch (error) {
    $.ui.log(`afk could not run /${held.command} here (${textOf(error)}). The window stays as it is.`)
    return
  }
  if (held.then === undefined) return
  try {
    await $.prompt.submit({ text: held.then })
  } catch (error) {
    $.ui.log(`afk could not start this master again (${textOf(error)}). Send it any message.`)
  }
}

// The path of an ask that waits to be read, if there is one.
async function asked($) {
  const path = await $.env.get('AFK_WINDOW_REQUEST')
  return path && (await $.fs.exists(path)) ? path : undefined
}

// Reading an ask takes it away, so that it counts for the turn it was made in
// and never for a later one.
async function drop($) {
  try {
    const take = await asked($)
    if (take) await check($, { take })
  } catch {
    // The next ask that is read says what is wrong.
  }
}

async function afterTurn($, e) {
  const take = await asked($)
  if (take) {
    waiting?.timer?.cancel()
    waiting = undefined
    const { request, keep: refused, args, then } = await check($, { take, answer: e.answer })
    waiting = { command: request?.command, args, then, request, answer: e.answer }
    if (e.reason !== 'answer') return keep($, 'the turn did not end with an answer')
    if (spokenIn === e.turnId) return keep($, ARRIVED)
    if (stirred || refused) return keep($, stirred || refused)
    // The end of the turn on its way starts the wait.
    if (noticed) return isDated(waiting) ? keep($, ARRIVED) : undefined
  } else if (!waiting) {
    return
  } else if (e.reason === 'aborted') {
    return keep($, 'a turn was interrupted')
  }
  wait($)
}

export const register = on => {
  on('session.start', async ($, e, next) => {
    try {
      const { CLAUDE_PLUGIN_DATA: data, CLAUDE_PID: pid } = await $.process.hookEnv()
      await $.env.set('AFK_WINDOW_REQUEST', `${data}/window-${pid}.json`)
      // Who wrote before the module started is not known: a person may have.
      await share($, async () => ({ spokeAt: facts.spokeAt ?? await $.clock.now() }))
      await drop($)
    } catch {
      // Without the variable `pool.mjs` says that no module runs here.
    }
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    const notice = isNotice(e)
    if (e.turnId !== undefined && !notice && !OTHER_SESSION.includes(e.origin.kind)) spokenIn = e.turnId
    if (!notice) stir($, ARRIVED)
    else {
      noticed = true
      if (waiting && isDated(waiting)) keep($, ARRIVED)
      waiting?.timer?.cancel()
      if (waiting) waiting.timer = undefined
    }
    await arrival($, isPerson(e))
    return next(e)
  })

  on('command.run', async ($, e, next) => {
    stir($, 'a command was typed')
    if (e.origin?.kind !== 'plugin') await share($, async () => ({ spokeAt: await $.clock.now() }))
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      if (!noticed) stir($, 'a turn of unknown origin started')
      await arrival($)
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) stirred = noticed = undefined
    const result = await next(e)
    if (e.agentId === undefined && !broken) {
      await share($, async () => ({ tokens: (await $.session.usage()).context.tokens }))
      try {
        await afterTurn($, e)
      } catch (error) {
        failed($, error)
      }
    }
    return result
  })

  on('session.end', async ($, e, next) => {
    waiting?.timer?.cancel()
    waiting = stirred = noticed = undefined
    broken = false
    await share($, async () => ({ tokens: undefined }))
    await drop($)
    return next(e)
  })
}
