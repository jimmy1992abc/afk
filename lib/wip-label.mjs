// Adds the configured work-in-progress label to scoped Issues. Best-effort by
// design: every outcome is one printed line and the exit is 0, so a tracker
// that refuses never stops the run that called it.

import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { readConfigSectionStrict } from './config.mjs';
import { labelCommand, resolveForge } from './forge.mjs';
import { resolveCliBin, spawnCli } from './gate/spawn.mjs';

const PREFIX = 'wip-label:';
const TIMEOUT_MS = 60_000;
const USAGE = `${PREFIX} usage: --afk-dir <main-worktree>/.afk --remote <origin url> <id>...`;

function firstLine(text) {
  return String(text ?? '').split(/\r?\n/).map((line) => line.trim()).find(Boolean)?.slice(0, 200) ?? '';
}

// The selector alone must name the repository: an ambient GH_HOST or GH_REPO
// would otherwise move a write the config bound elsewhere.
function childEnv(env) {
  const result = { ...env };
  delete result.GH_HOST;
  delete result.GH_REPO;
  return result;
}

function hostAmbiguous(fields, env) {
  const configured = String(fields['github-repository'] ?? '').trim();
  const host = String(env.GH_HOST ?? '').trim();
  if (!configured || !host || host.toLowerCase() === 'github.com') return '';
  return configured.split('/').filter(Boolean).length === 2 ? host : '';
}

function run(command, env, timeoutMs) {
  const childEnvironment = childEnv(env);
  let result;
  try {
    result = spawnCli(resolveCliBin(command.bin, { env: childEnvironment }), command.args, {
      // SIGKILL: a CLI that handles SIGTERM would otherwise outlive its timeout.
      encoding: 'utf8', env: childEnvironment, timeout: timeoutMs, killSignal: 'SIGKILL', windowsHide: true,
    });
  } catch (error) {
    // A value the launcher refuses outright (a NUL byte) must not cost the remaining Issues their lines.
    return `${command.bin} could not be started (${error.code || error.message})`;
  }
  if (result.error?.code === 'ETIMEDOUT') return `timed out after ${timeoutMs} ms`;
  if (result.error) return `${command.bin} could not be started (${result.error.code || result.error.message})`;
  if (result.status !== 0) {
    const reason = firstLine(result.stderr) || firstLine(result.stdout);
    return `exit ${result.status ?? result.signal}${reason ? `: ${reason}` : ''}`;
  }
  return '';
}

export function labelIssues({ afkDir, remoteUrl, ids, env = process.env, timeoutMs = TIMEOUT_MS }) {
  const skip = (reason) => ({ lines: [`${PREFIX} SKIPPED: ${reason}`] });
  let fields;
  try {
    fields = readConfigSectionStrict(join(afkDir, 'config.md'), 'forge').fields;
  } catch {
    return skip('configuration is unreadable');
  }
  const label = String(fields['wip-label'] ?? '').trim();
  if (!label) return skip('no wip-label configured');
  const { forge } = resolveForge({ configFields: fields, remoteUrl });
  const ambiguousHost = forge === 'github' ? hostAmbiguous(fields, env) : '';
  if (ambiguousHost) {
    return skip(`host ambiguous — GH_HOST names ${ambiguousHost}; qualify \`github-repository\` as HOST/OWNER/REPO`);
  }
  const options = { remoteUrl, repository: fields['github-repository'] };
  const lines = [];
  for (const id of ids) {
    const command = labelCommand(forge, id, label, options);
    if (command.unsupported) {
      // A forge-wide refusal is the same for every id, so it is said once.
      const line = `${PREFIX} SKIPPED: ${command.unsupported}`;
      if (!lines.includes(line)) lines.push(line);
      continue;
    }
    const failure = run(command, env, timeoutMs);
    lines.push(failure ? `${PREFIX} #${id} FAILED: ${failure}` : `${PREFIX} #${id} labelled ${label}`);
  }
  return { lines };
}

function parseArgs(argv) {
  const options = { ids: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--afk-dir' || arg === '--remote') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) return null;
      options[arg === '--afk-dir' ? 'afkDir' : 'remoteUrl'] = value;
      i += 1;
    } else if (arg.startsWith('--')) {
      return null;
    } else {
      options.ids.push(arg);
    }
  }
  return options.afkDir && options.remoteUrl && options.ids.length ? options : null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const options = parseArgs(process.argv.slice(2));
  if (!options) {
    process.stderr.write(`${USAGE}\n`);
    process.exit(2);
  }
  for (const line of labelIssues(options).lines) process.stdout.write(`${line}\n`);
}
