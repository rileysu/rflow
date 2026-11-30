# Changelog

## 1.3.0

- `/rflow:audit` publishes each bug pick as its own `report:bug` Report and all its deepening opportunity and doc drift picks together as one `report:request` Report, each pick a numbered lead in pick list order. The split rule lives in the Reports section of the tickets reference, which `/rflow:retro` now points to with no change to how it publishes. Before, an audit filed one Report per pick, so nine request findings became nine issues.

## 1.2.0

- `/rflow:retro` reads the current session for moments where the agent struggled and lists environment fixes in six categories, each quoting the moment it came from, then publishes the fixes the user picks as Reports in the repo that owns each fix. A report can now hold several numbered leads, and `rflow ticket --repo <owner/name>` opens an issue in another repo, keeping it when that repo refuses its labels. Before, a session's lessons ended with the session.

## 1.1.0

- `/rflow:implement`'s review loop also fixes each fixable finding, being one whose reviewer names a `Fix` of one obvious change inside the branch's files, and any finding rated Blocker now blocks. Before shipping it lists each finding it fixed and asks which of the findings it left to fix. Before, a non-blocking finding with a one-line fix rode into the pull request for the user to catch.

## 1.0.2

- `rflow ship` reads a failed or passed check under gh 2.106 or later, which writes a polling hint to stderr beside `gh pr view`'s answer. Before, ship mistook the hint for a stale head and waited 30 minutes before reporting the checks as still pending.

## 1.0.1

- The plugin description names the flows rflow has, being setup, audit, investigate, plan, implement and wayfinder, in place of the removed grill, review and tweak flows.

## 1.0.0

rflow is one plugin for Claude Code and OpenCode 2.1 or later. One install delivers every flow, practice and agent, with no other plugin needed. Each flow runs in a worktree at `../.worktrees/<repo>-<branch>` and ends in a pull request on GitHub, the only tracker.

### Flows

| Flow | Does |
| --- | --- |
| `/rflow:setup` | Merges `.claude/settings.json` and `opencode.json` or `opencode.jsonc`, copies `models.json`, writes `docs/development.md`, adds a `## rflow` section to `AGENTS.md` or `CLAUDE.md`, and creates the ticket labels |
| `/rflow:audit [scope]` | Sweeps a path, area, git ref or the hot spots for bugs, deepening opportunities and doc drift, and publishes the findings the user picks as Report tickets |
| `/rflow:investigate <bug>` | Diagnoses a bug in a docs worktree, records glossary terms and ADRs, and publishes the fix as one Implementation ticket or a spec with tickets |
| `/rflow:plan <what to build \| file \| issue>` | Grills how to build work already decided, records glossary terms and ADRs, and publishes a spec with Implementation tickets or one Implementation ticket, plus a HITL Task for manual work |
| `/rflow:implement <ref>` | Builds an Implementation ticket with no parent, or every ticket of a spec, through `develop` on one branch, and reviews it with `review-code` until nothing blocks |
| `/rflow:wayfinder <idea \| map \| ticket on a map>` | Charts a question to decide before anything is built as a map of Research, Prototype, Grilling and Task tickets, works the map a session at a time, and closes it with its answer |

### Practices

- `start` opens a flow's worktree and `finish` ships its branch as a pull request, then removes the worktree.
- `grilling`, `research` and `prototype` answer questions with the user, from primary sources and with throwaway code.
- `develop`, `design-code`, `diagnose-bugs` and `review-code` build, design, debug and review code.
- `document-domain`, `document-decisions` and `document-development` keep `docs/glossary.md`, `docs/adr/` and `docs/development.md`.
- `write-tickets`, `resolve-ticket`, `write-pr` and `write-skills` publish tickets, close tickets by a resolution comment, write pull request bodies and write skills.

### Agents

`developer`, `researcher` and `reviewer` run on the `deep` tier and `integrator` on the `fast` tier, with each tier's model named per harness in `models.json`.

### Script

`scripts/rflow` holds every step that must behave the same each run, being `open`, `status`, `ship`, `close`, `merge`, `graph`, `claim`, `resolve`, `ticket`, `labels`, `hotspots` and `help`. It prints values as `key=value` lines and runs on bash 3.2.

### Upgrading from 0.x

The flows `grill`, `to-spec`, `to-tickets`, `tweak-pr`, `review-pr`, `implement-ticket` and `implement-spec` are gone. Use `/rflow:plan` in place of `grill`, `to-spec` and `to-tickets`, and `/rflow:implement` in place of both implement flows. Run `/rflow:setup` again in a repo set up by 0.x, so that it gains `models.json`, `docs/development.md` and the `type:`, `session:`, `report:` and `kind:` labels.
