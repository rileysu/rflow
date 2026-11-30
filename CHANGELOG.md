# Changelog

## 1.0.3

- The README's opening description notes the audit runs in the current checkout, so it no longer implies every flow opens a worktree and matches the flows table row for the audit.
- The write-tickets Body rule carves a Report's Evidence section out of the "names behaviour and decisions rather than file paths or code" rule, so a published Report keeps its file and line evidence.
- The audit's Design question asks `design-code`'s five suspect questions and deletion test rather than restating them, so the deepening-opportunity vocabulary lives in one place.
- The audit's last step names the flow a report's label routes to by pointing at the Reports section of `tickets.md`, instead of restating the `investigate` and `plan` commands, so the routing lives in one place.
- `review-code` and `audit` brief their reviewers from one shared `references/reviewer-dispatch.md` instead of `audit` reaching into `review-code`'s private templates, so reviewer dispatch is one module both cite.
- The `design-code` adaptation comment no longer claims rflow keeps `DEEPENING.md` and `DESIGN-IT-TWICE.md`, which it does not ship, and now names only the files the skill ships.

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
