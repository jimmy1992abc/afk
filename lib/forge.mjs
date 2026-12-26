// One place decides which forge a repository lives on, so no skill or helper
// names a CLI. Dispatch is keyed to the resolved forge, never to which CLI
// happens to run: `gh` installed and authed against a different host answers
// `issue view 42` from some other repository with status 0, so a helper that
// tries the command and treats failure as absence gets no signal at all.

import { pathToFileURL } from 'node:url';

import { readConfigSectionStrict } from './config.mjs';

export const FORGES = ['github', 'azure-devops'];

// Host suffixes, matched on the host alone after the userinfo is stripped — a
// substring test would accept `github.com.<attacker>` and aim a credential at
// it.
const HOSTS = [
  { forge: 'github', suffixes: ['github.com'] },
  {
    forge: 'azure-devops',
    suffixes: ['dev.azure.com', 'ssh.dev.azure.com', 'visualstudio.com'],
  },
];

// Git's network transports. Any other remote — a path, `file://`, a scheme git
// hands to a helper — is read by git as local or unknown, so a host-like segment
// in it names no tracker.
const NETWORK_SCHEMES = new Set(['ssh:', 'git+ssh:', 'ssh+git:', 'git:', 'http:', 'https:', 'ftp:', 'ftps:']);

// One parse feeds both the host match and the organization, so they can never
// disagree about where a remote's path begins.
function parseRemote(remoteUrl) {
  const url = String(remoteUrl ?? '').trim();
  if (!url) return null;
  // git hands `<transport>::<address>` to a remote helper.
  if (/^(?:[a-z0-9][a-z0-9+.-]*)?::/i.test(url)) return null;
  // scp-style (`git@host:path`) is not a URL. A one-letter host is a drive,
  // which git on Windows reads as a local path. git ends the host at the first
  // colon, and takes a bracketed host out of the user part, so either before the
  // `@` leaves no host to name.
  const scp = /^(?:([^@/\s]+)@)?([^@/:\s]+):(?!\/\/)(.*)$/.exec(url);
  if (scp) {
    const [, userinfo = '', host, path] = scp;
    return host.length === 1 || /[:[\]]/.test(userinfo) ? null
      : { host: host.toLowerCase(), path, written: path, port: '', protocol: 'scp' };
  }
  const [, authority, written] = /^[a-z][a-z0-9+.-]*:\/\/([^/]*)([\s\S]*)$/i.exec(url) ?? [];
  // The URL parser ends the authority at these, or drops them; git does not.
  if (authority === undefined || /[\\?#\s]/.test(authority)) return null;
  try {
    const { hostname, pathname, port, protocol } = new URL(url);
    // git decodes an ssh or git URL before it splits the host from the path.
    const user = authority.slice(0, authority.lastIndexOf('@') + 1);
    const read = /^(?:http|ftp)s?:$/.test(protocol) ? user : decodeURIComponent(user);
    if (/[/[\]]/.test(read)) return null;
    return hostname && NETWORK_SCHEMES.has(protocol)
      ? { host: hostname.toLowerCase(), path: pathname, written, port, protocol }
      : null;
  } catch {
    return null;
  }
}

function hostOf(remoteUrl) {
  return parseRemote(remoteUrl)?.host ?? null;
}

export function detectForge(remoteUrl) {
  const host = hostOf(remoteUrl);
  if (!host) return null;
  for (const { forge, suffixes } of HOSTS) {
    for (const suffix of suffixes) {
      if (host === suffix || host.endsWith(`.${suffix}`)) return forge;
    }
  }
  return null;
}

// `known: false` travels with an unrecognised configured value so a caller can
// say which forge it could not serve. Substituting a default here would run a
// GitHub command against whatever the operator meant instead.
export function resolveForge({ configPath, remoteUrl, configFields } = {}) {
  const fields = configFields ?? (configPath ? readConfigSectionStrict(configPath, 'forge').fields : {});
  const configured = fields.forge;
  if (configured) {
    return { forge: configured, source: 'config', known: FORGES.includes(configured) };
  }
  const detected = detectForge(remoteUrl);
  if (detected) return { forge: detected, source: 'remote', known: true };
  return { forge: 'github', source: 'default', known: true };
}

// `.afk/config.md` must hold no secret, but argv is readable by any process on
// the box, so a pasted userinfo is dropped rather than trusted to be harmless.
function withoutUserinfo(value) {
  return String(value ?? '').trim().replace(/^([a-z][a-z0-9+.-]*:\/\/)?[^/?#\s]*@/i, '$1');
}

// The repository a remote names, in the `[HOST/]OWNER/REPO` form `gh` takes.
// An unrecognised host is kept in the selector: it still has to be named, or
// `GH_REPO` decides, and `gh` refuses a host it was never authenticated against.
// A path of any other shape names no repository: two of its segments could name
// a different one. Neither does a path the URL parser rewrote: git can read the
// written one differently.
export function githubRepository(remoteUrl) {
  const parsed = parseRemote(remoteUrl);
  if (!parsed || parsed.path !== parsed.written) return null;
  // An HTTP port names an endpoint a selector cannot carry: `gh` would use the
  // host's default one, which may serve another tracker.
  if (parsed.port && /^https?:$/.test(parsed.protocol)) return null;
  const segments = parsed.path.replace(/^\//, '').replace(/\/$/, '').split('/');
  if (segments.length !== 2) return null;
  const [owner, repo] = [segments[0], segments[1].replace(/\.git$/, '')];
  if (![owner, repo].every((name) => /^(?!\.{1,2}$)[\w.-]+$/.test(name))) return null;
  return detectForge(remoteUrl) === 'github'
    ? `${owner}/${repo}`
    : `${parsed.host}/${owner}/${repo}`;
}

// Positive-integer only: the reference reaches an argv, and a leading dash
// would be read as a flag by either CLI.
function issueId(reference) {
  const raw = String(reference ?? '').trim();
  return /^[0-9]+$/.test(raw) && Number(raw) > 0 ? raw : null;
}

// The organization a remote names, as the URL `az` takes. Azure DevOps writes it
// as the first path segment on `dev.azure.com`, and as the subdomain on the
// legacy host — except on its shared ssh host, which carries it in the path.
export function azureOrganization(remoteUrl) {
  const parsed = parseRemote(remoteUrl);
  // Only an Azure-shaped remote names an Azure organization. Reading the first
  // path segment of any other host would turn `<code-host>/<owner>/<repo>` into
  // an organization of the same name — which may exist, and is the case the
  // `forge:` key is set for.
  if (!parsed || detectForge(remoteUrl) !== 'azure-devops') return null;
  const { host, path, written } = parsed;
  if (host.endsWith('.visualstudio.com') && !host.startsWith('vs-ssh.')) {
    return `https://dev.azure.com/${host.slice(0, host.indexOf('.'))}`;
  }
  const organization = (value) => {
    const segments = value.split('/').filter(Boolean);
    // The ssh form prefixes the path with a protocol version.
    if (segments[0] === 'v3') segments.shift();
    return segments[0];
  };
  // git can read the written path differently, so both have to name the same one.
  const named = organization(path);
  return named && named === organization(written) ? `https://dev.azure.com/${named}` : null;
}

// `gh` resolves its repository from the checkout. It refuses a host it was
// never told is GitHub, so an unrecognised remote — a self-hosted install,
// typically — is left to it. A remote belonging to a DIFFERENT known forge is
// not: there `gh` reads its repository from the environment instead, and the
// tracker would be chosen by ambient state rather than by config. Reads and
// writes share this one selection. It always names the host: without one `gh`
// takes `GH_HOST`, or its sole configured host, so the same OWNER/REPO could
// reach another tracker. `env` is the environment the command will run in.
export function githubSelector({ remoteUrl, repository, env = process.env } = {}) {
  // A set value is validated even when stripping its userinfo leaves nothing:
  // falling back to the remote would pick a tracker the config did not name.
  if (String(repository ?? '').trim()) {
    const configured = withoutUserinfo(repository);
    const parts = configured.split('/');
    if (!parts.every(Boolean) || (parts.length !== 2 && parts.length !== 3)) {
      return { unsupported: `\`github-repository\` is not OWNER/REPO or HOST/OWNER/REPO: ${configured}` };
    }
    if (parts.length === 3) return { repo: configured };
    const host = String(env?.GH_HOST ?? '').trim();
    if (host && host.toLowerCase() !== 'github.com') {
      return { unsupported: `host ambiguous — GH_HOST names ${host}; qualify \`github-repository\` as HOST/OWNER/REPO` };
    }
    return { repo: `github.com/${configured}` };
  }
  // A remote belonging to a known different forge names no GitHub repository;
  // deriving one from its path would build a plausible bogus selector.
  const detected = detectForge(remoteUrl);
  const derived = detected && detected !== 'github' ? null : githubRepository(remoteUrl);
  if (!derived) {
    return { unsupported: 'no GitHub repository — set `github-repository` under `## forge`' };
  }
  return { repo: derived.split('/').length === 2 ? `github.com/${derived}` : derived };
}

const ISSUE_COMMAND = {
  github: (id, options = {}) => {
    const selected = githubSelector(options);
    if (selected.unsupported) return { unsupported: selected.unsupported };
    return { bin: 'gh', args: ['issue', 'view', id, '--repo', selected.repo] };
  },
  // Work item ids are organization-scoped rather than per-repository, so the
  // directory the command runs in does not narrow the id. Without an explicit
  // organization `az` answers from whichever one is configured as its global
  // default, which is the wrong-tracker read this module exists to prevent, so
  // the organization comes from the remote and `--detect` is turned off.
  'azure-devops': (id, { remoteUrl, organization } = {}) => {
    const org = withoutUserinfo(organization) || azureOrganization(remoteUrl);
    if (!org) {
      return {
        unsupported:
          'no Azure DevOps organization — set `azure-organization` under `## forge`',
      };
    }
    return {
      bin: 'az',
      args: [
        'boards', 'work-item', 'show', '--id', id,
        '--organization', org,
        '--detect', 'false', '--output', 'json',
      ],
    };
  },
};

export function issueCommand(forge, reference, options = {}) {
  const id = issueId(reference);
  if (!id) return { unsupported: `not a positive issue reference: ${reference}` };
  const build = ISSUE_COMMAND[forge];
  if (!build) return { unsupported: `no issue adapter for forge: ${forge}` };
  return build(id, options);
}

// Add-only: removal is the project's decision. The `=` form keeps a label that
// begins with a dash one argument, and `gh` reads the value as CSV, so a comma
// or a double quote would add a label nobody configured.
export function labelCommand(forge, reference, label, options = {}) {
  const id = issueId(reference);
  if (!id) return { unsupported: `not a positive issue reference: ${reference}` };
  if (forge !== 'github') return { unsupported: `no label adapter for forge: ${forge}` };
  const value = String(label ?? '').trim();
  if (!value) return { unsupported: 'no label to add' };
  if (value.includes(',')) return { unsupported: `a label holding a comma is read by gh as two labels: ${value}` };
  if (value.includes('"')) return { unsupported: `a label holding a double quote is parsed by gh as CSV: ${value}` };
  const selected = githubSelector(options);
  if (selected.unsupported) return { unsupported: selected.unsupported };
  return { bin: 'gh', args: ['issue', 'edit', id, '--repo', selected.repo, `--add-label=${value}`] };
}


function optVal(argv, flag) {
  const i = argv.indexOf(flag);
  const next = i >= 0 ? argv[i + 1] : undefined;
  return next && !next.startsWith('--') ? next : '';
}

// `afk-init` records the forge, and the value it writes outranks the remote at
// every later read. Deriving it by hand there would let the recorded value and
// this module disagree, so the bootstrap asks this one implementation instead.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const remote = optVal(process.argv.slice(2), '--remote');
  if (!remote) {
    process.stderr.write('forge: --remote <url> is required\n');
    process.exit(2);
  }
  const forge = detectForge(remote);
  process.stdout.write(
    `${JSON.stringify({
      forge,
      reason: forge ? 'detected from the remote host' : 'no known forge for this host',
      azureOrganization: forge === 'azure-devops' ? azureOrganization(remote) : null,
      githubRepository: forge === 'github' ? githubRepository(remote) : null,
    }, null, 2)}\n`,
  );
}
