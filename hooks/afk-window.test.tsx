// The window module under the engine's own kit: `claude plugin test .`. The
// scenarios are those `node --test` runs on its stand-in host.

import { describe, expect, mock, test } from 'claude-code/testing'

import { SCENARIOS, answerOf } from './fixtures/window-scenarios.mjs'

const PATH = '/data/window-77.json'

async function engineHost($, on) {
  const files = new Map()
  const clock = mock.clock(on)
  const env = {}
  const world: any = {}
  let turns = 0
  const host: any = { ran: [], said: [], submitted: [], world, facts: () => JSON.parse(env.AFK_WINDOW_FACTS), asking: () => files.has(PATH), ask: request => files.set(PATH, JSON.stringify(request)) }
  on('process.hookEnv', () => ({ value: { CLAUDE_PLUGIN_DATA: '/data', CLAUDE_PID: '77' } }))
  on('process.run', async (_, e) => {
    await world.onCheck?.()
    const whole = { isStdoutTruncated: false, isStderrTruncated: false }
    if (world.checkFails) return { value: { ...whole, exitCode: 1, stdout: '', stderr: 'boom' } }
    return { value: { ...whole, exitCode: 0, stdout: JSON.stringify(answerOf(JSON.parse(e.init.stdin), files, world)), stderr: '' } }
  })
  on('env.get', (_, e) => ({ value: env[e.name] }))
  on('env.set', (_, e) => { env[e.name] = e.value; return { value: {} } })
  on('fs.exists', (_, e) => ({ value: files.has(e.path) }))
  on('prompt.read', () => ({ value: { text: world.draft ?? '', cursor: 0 } }))
  on('ui.log', (_, e) => { host.said.push(e.text); return { value: undefined } })
  on('command.run', (_, e) => {
    if (e.origin.kind !== 'plugin') return { text: '' }
    if (world.refuse) throw new Error(world.refuse)
    host.ran.push({ command: e.command, args: e.args })
    return { text: '' }
  })
  on('prompt.submit', (_, e) => {
    if (e.origin.kind === 'plugin' && e.text !== 'x') {
      if (world.refuseSubmit) throw new Error(world.refuseSubmit)
      host.submitted.push(e.text)
    }
    return { text: e.text }
  })
  on('session.usage', () => ({ value: { startedAt: 0, context: { tokens: world.tokens, window: 1_000_000 }, rateLimits: [] } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.end', (_, e) => ({ sessionId: e.sessionId }))

  const presentation = { isFullscreen: false, columns: 80 }
  host.prompt = prompt => $.prompt.submit({ text: 'x', wait: false, ...prompt })
  host.command = (command, origin = { kind: 'sdk' }) => $.command.run({ command, args: '', origin, presentation })
  host.end = reason => $.session.end({ reason, sessionId: 's', resume: {} })
  host.advance = seconds => clock.advance(seconds * 1000)
  host.turn = async ({ prompt, during, agentId, reason = 'answer', lasts = 0 }: any = {}) => {
    const turnId = `t${(turns += 1)}`
    const loop = agentId ? { agentId } : {}
    if (prompt) await host.prompt(prompt)
    await $.turn.start({ text: '', turnId, ...loop })
    if (during) await host.prompt({ ...during, turnId })
    await host.advance(lasts)
    await $.turn.complete({ answer: 'the answer', turnId, reason, durationMs: 1, ...loop })
  }
  await $.session.start({ source: 'startup', sessionId: 's', cwd: '/w' })
  return host
}

describe('the window module on the engine', () => {
  for (const [name, scenario] of Object.entries(SCENARIOS)) {
    test(name, async ($, on) => scenario(await engineHost($, on), (actual, expected) => expect(actual).toEqual(expected)))
  }
})
