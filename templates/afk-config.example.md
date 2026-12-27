# afk config — all optional; omit a line to auto-detect. Personal, gitignored.

## commands
test:
lint:
build:

## plugin
pluginRoot:

## external gate
gates:    codex
                         # ordered required roles: outer → ... → final; one item = single gate
# gates:  codex > kimi   # opt-in: ordered double review (Codex outer → Kimi final);
                         #   or pass -codex -kimi on one handoff for that run only
priority: codex > claude > kimi > glm # closed fallback pool for an ineligible preferred role
                         # explicit profiles may also name deepseek, mimo or gemini; none is a built-in fallback
design-gate: off         # opt-in pilot: one gate over the design doc before code
                         #   off (default) · risky (design-heavy/high-blast-radius only) · on (every issue)
# implementer:           # who writes the code, if not the driver (relay). May only
                         # BLOCK a gate, never permit one: a value here is written
                         # once and goes stale, so it must not outrank a live signal.

## review
finding-classes: on      # on (default): repair classes A and B, fold in C, record D · off: the rules of 1.5.0
                         # absent or blank reads as on; any other value is reported and read as off
# known-risks:           # repository folder for the records of class D; blank: docs/known-risks/
                         # where the project has it, else a list in the PR body
# max-fix-cycles:        # optional nonnegative integer; blank: with the classes on, the internal
                         # review repairs until no A or B is open and each role gets one repair
                         # batch; with them off, no numeric cap
                         # resource-cap increases need explicit budget authorization
                         # original baseline and consumed/reserved amounts survive resumes
                         # exhaustion leaves unresolved repairs outstanding

## direction
mode: off
# max-audit-attempts:    # optional nonnegative integer; blank has no attempt cap
# Frozen sources and explicit operator amendments preserve consumed calls.
# Existing runs stay off until explicitly initialized with recoverable history.
# Shadow adds observations without direction-only holds; required needs a current
# source-grounded endpoint COMPLETE alongside ordinary checks and authority.

## forge
# forge:                 # github · azure-devops. Omit to detect from the origin
                         # remote, else github. Set it when the remote host is
                         # not the tracker's, so an id is not read from whichever
                         # CLI answers first.
# azure-organization:    # https://dev.azure.com/<org>. Required only when the
                         # forge is azure-devops and origin is on another host —
                         # there is no Azure remote to read the org from, and a
                         # same-named org on another host may exist.
# github-repository:     # [HOST/]OWNER/REPO. The same, for a github forge whose
                         # origin is elsewhere: gh would otherwise pick the
                         # repository from the checkout or its environment.
# wip-label:             # one label the driver adds to each scoped Issue when it
                         # creates the Issue's branch or opens its PR, and the
                         # master when the session checks in; add-only, best-effort.
                         # No comma, double quote or `#` in it. Blank: no label.

## checks
# remote-ci:             # expected (default) · detect · absent · off. Enabled modes govern
                         # what an empty or unanswered reading means: detect
                         # settles it once the window closes, absent at once,
                         # expected never. It adds no required check of its
                         # own; deferred Draft validation must actually run.
                         # off finishes locally with all reviews and checks,
                         # without CI reads or automatic push/PR/ready/merge.

## merge
policy: leave-open       # leave-open · merge-to-unblock · merge-when-green

## resume
auto-resume: notify      # off: silent · notify (default): surface a paused run · auto: resume one
                         # acts when a window opens; a pause inside an open window is not resumed

## economy
economy: on              # on (default): trim optional work, never a required gate · off
                         # absent or blank reads as on; any other value is reported and read as on

## standing
# Standing operator rulings every master reads at intake. A key stands only with
# a valid value and its `-grant` line: who, when (as YYYY-MM-DD HH:MM UTC), the
# words in English paraphrase. That whole line is the grant, also after a `#`:
# put no comment on it. You set them; a master shows the lines.
# Absent: each master asks as before.
# pool-prompt-binds:     # on · off: a starter prompt the master sends into a pool window binds there, and a worker there accepts a new master without asking
# pool-prompt-binds-grant:
# session-limit:         # positive integer: live worker sessions · off
# session-limit-grant:
# pool-self-clear:       # on · off: a finished pool window clears itself 20 seconds after its closing message
# pool-self-clear-grant:
# pool-self-compact:     # on · off: a worker may compact its own conversation while it waits
# pool-self-compact-grant:
# master-self-clear:     # on · off: the window of a master with a pool clears itself at a quiet point and goes on from .afk/master/
# master-self-clear-grant:

## invariants
