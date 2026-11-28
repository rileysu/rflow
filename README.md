# rflow

A plugin for Claude Code and OpenCode that runs work in worktree flows, with the same commands in both. One install delivers every flow and every practice the flows call. Each flow opens a worktree at `../.worktrees/<repo>-<branch>`, runs the work, and ends with `/rflow:finish`, which opens a pull request (GitHub) or merges locally (local markdown tracker), and removes the worktree.

## Install

The flows use `git` and `gh` for a GitHub tracker and `/rflow:review-pr`.

### Claude Code

```sh
claude plugin marketplace add rileysu/rflow
claude plugin install rflow@rflow
```

### OpenCode

Add rflow to `plugins` in `opencode.json`. `/rflow:setup` writes this entry into a repo's `opencode.json` for you.

```json
{
  "plugins": ["rflow@git+https://github.com/rileysu/rflow.git"]
}
```

rflow supports OpenCode 2.1 or later and is tested against 2.1.4. On an older OpenCode the plugin logs one line and stays inert.

## Flows

| Command | Branch | Does | You type |
| --- | --- | --- | --- |
| `/rflow:setup` | `chore/rflow-setup` | Merges `.claude/settings.json` and `opencode.json`, writes `models.json` and `docs/development.md`, adds the `## rflow` section to `CLAUDE.md`, and creates the labels | Nothing |
| `/rflow:grill <topic>` | `docs/<topic>` | Grills with glossary and ADRs | `/rflow:to-tickets`, after `/rflow:to-spec` for a spec |
| `/rflow:investigate <bug>` | `docs/<bug>` | Diagnoses the cause, leaving the fix to the tickets | Same as grill |
| `/rflow:audit [scope]` | `docs/audit-<scope>`, or `docs/audit-<YYYY-MM-DD>` with no scope | Sweeps a path, area, git ref or the hot spots for bugs, deepening opportunities and doc drift, and logs the findings you pick | Same as grill |
| `/rflow:to-spec` | The current one | Publishes the conversation as a spec labelled `ready-for-agent` | Confirmation of the test seams |
| `/rflow:to-tickets [ref]` | The current one | Breaks the conversation, or the spec you name, into tickets labelled `ready-for-agent`, and publishes them to the tracker | Approval of the breakdown |
| `/rflow:implement <ref>` | `<kind>/<title>` | Implements an Implementation ticket with no parent, or every ticket of a spec in parallel subagents, reviewed until nothing blocks | Nothing |
| `/rflow:review-pr <pr>` | Detached at the PR head | Two-axis code review, optionally posted | Confirmation to post |
| `/rflow:tweak-pr <pr> <guidance>` | The PR's own branch | Splits the guidance into cited code changes and requirement changes, edits the spec and its tickets for a requirement change, updates glossary terms and ADRs before the code, builds them, reviewed until nothing blocks | Confirmation when a change edits the spec, a glossary term or an ADR, or needs a new test seam |
| `/rflow:wayfinder <idea \| map \| ticket>` | `docs/<idea>` or `docs/<ticket>` for a HITL session, plus a pushed, never merged `prototype/<ticket>` for a Prototype ticket | Charts a question too big for one session of deciding as a map of Research, Prototype, Grilling and Task tickets on GitHub, or works the map's AFK frontier tickets in the background beside one HITL ticket, or resolves one such ticket with no map, and closes the map with its answer and next steps | Approval of each new ticket and of the map's answer, then `/rflow:wayfinder <map>` for each next session and `/rflow:plan <map>` for each next step that needs one |
| `/rflow:finish` | The current one | Ships and cleans up | Only after fixing a failed check |

Run every flow from the main checkout, on the default branch, except `/rflow:to-spec` and `/rflow:to-tickets`, which run in the conversation and worktree of the flow that hands off to them. Branches are named from the first five words of the topic or title, and start from the default branch after a fast-forward from its remote. `/rflow:tweak-pr` instead checks out the open pull request's own branch, tracking its remote.

`/rflow:implement` runs `rflow:review-code` in a loop before it ships. A finding that cites a documented standard or a spec line blocks, and the loop asks you after three rounds that still block. Docs and setup branches ship without a code review.

Claude Code asks for approval each time a flow enters its worktree, because the worktree sits outside `.claude/worktrees/`. No permission rule skips that prompt, and declining it stops the flow.

`/rflow:finish` removes the worktree once checks pass, before the pull request merges. The branch stays on the remote for review comments that come later.

## Settings written by setup

`/rflow:setup` merges [flows/setup/settings.json](flows/setup/settings.json) into `.claude/settings.json`, keeping the keys already there and letting the template win where both set one. It registers the `rflow` marketplace, enables `rflow@rflow`, and sets `disableBundledSkills: true`. That turns off Claude Code's bundled skills for everyone who works in the repo, so they stop taking up context. It merges [flows/setup/opencode.json](flows/setup/opencode.json) into `opencode.json` by the same rule, adding rflow to `plugins` so the repo is ready for OpenCode too, and loads `docs/development.md` into every OpenCode session through `instructions`. It also sets `experimental.subagent_depth` to 2, since OpenCode lets a subagent start another one only above the default depth of 1, and `wayfinder` can start an agent that starts its own.

Setup also copies [flows/setup/models.json](flows/setup/models.json) to `models.json` at the repo root. Each agent in `agents/` names a `tier`, being `fast`, `standard` or `deep`, and `models.json` names the model of each tier for Claude Code and for OpenCode. Edit it to change which model an agent runs on, such as an OpenCode provider other than OpenRouter. Without it, agents run on the session's model.

## Development

```sh
bats tests/                                   # script tests in throwaway repos
shellcheck -x scripts/rflow tests/rflow.bats
claude plugin validate . --strict
npm install && node --test                    # OpenCode plugin tests
claude --plugin-dir .                         # try the flows
```

CI runs the first four. Conventions for skills and the script are in [.claude/CLAUDE.md](.claude/CLAUDE.md).

## License

MIT. The flows `implement`, `audit`, `tweak-pr`, `wayfinder`, `to-spec` and `to-tickets`, and the practices `grilling`, `document-domain`, `document-decisions`, `diagnose-bugs`, `design-code`, `review-code`, `develop`, `write-pr`, `research` and `prototype`, are adapted from [Matt Pocock's MIT-licensed skills](https://github.com/mattpocock/skills), see [LICENSE](LICENSE).
