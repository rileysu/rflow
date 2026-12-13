<p align="center"><img src="assets/logo.svg" alt="rflow logo" width="200"></p>

# rflow

A plugin for Claude Code and OpenCode that runs work in worktree flows, with the same commands in both. One install delivers every flow and every practice the flows call. Each flow opens a worktree at `../.worktrees/<repo>-<branch>`, runs the work, and ends with `/rflow:finish`, which opens a pull request on GitHub and removes the worktree.

## Install

The flows use `git`, and `gh` for GitHub issues and pull requests.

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
| `/rflow:setup` | `chore/rflow-setup` | Merges `.claude/settings.json` and `opencode.json` (or `opencode.jsonc`), writes `models.json` and `docs/development.md`, adds the `## rflow` section to `AGENTS.md` when the repo has one and `CLAUDE.md` otherwise, and creates the labels | Nothing |
| `/rflow:audit [scope]` | None, it runs in the current checkout | Asks `rflow:review-code` the Bug, Design and Doc drift questions over a path, area, git ref or the hot spots, marks each finding the tracker already holds, and publishes the findings you pick as a Report each, grouped under one Batch in the repo when it publishes more than one, each Report holding one finding with its severity, evidence at file, line and ref, and sources | The numbers to publish, then the command that routes each published issue, each in a fresh session |
| `/rflow:retro` | None, it runs in the current checkout | Reads the current session for moments where the agent struggled, lists environment fixes in six categories with the moment each came from, and publishes the fixes you pick as a Report each, grouped under one Batch per owning repo when it publishes more than one there | The numbers to publish, then the command that routes each published issue, from a checkout of its repo, each in a fresh session |
| `/rflow:investigate <bug report \| batch>` | `docs/<bug>` | Diagnoses one bug Report, or the first open, unclaimed bug Report of a Batch, down to a red loop, a minimised repro, a confirmed hypothesis and a regression test seam, records any lasting glossary terms and ADRs, publishes the fix as one Implementation ticket or a spec with its tickets, and closes the Report with a link to it, or as not planned, closing its Batch after the last one, and names the command for the Batch's next Report. A Report that routes to another command stops with that command named. A finding that waits on you ships the docs and leaves the Report open and unassigned with a comment naming what it waits on | Approval of the shape, tickets, Tasks and test seams, or agreement that the finding needs no work |
| `/rflow:plan <what to build \| file \| issue \| batch>` | `docs/<topic>` | Grills how to build work already decided, records any lasting glossary terms and ADRs, and publishes a spec with its Implementation tickets or one Implementation ticket, plus a HITL Task for manual work, then closes the topic when it is a Report, being the first open, unclaimed request Report of a Batch if you name one, and closes its Batch after the last one, naming the command for the next Report. A Report that routes to another command stops with that command named. A Report whose outcome is still undecided ships the docs and stays open and unassigned with a comment naming what it waits on | Approval of the shape, tickets, Tasks and test seams, or agreement that the topic needs no work |
| `/rflow:implement <ref>` | `<kind>/<title>` | Implements an Implementation ticket with no parent, or every ticket of a spec in parallel subagents, reviewed in at most two review rounds, and for any other issue names what Routing gives it and stops | The numbers of leftover findings to fix, or nothing |
| `/rflow:wayfinder <idea \| map \| ticket on a map>` | `docs/<idea>` or `docs/<map>` for charting, `docs/<ticket>` for a HITL session, plus a pushed, never merged `prototype/<ticket>` for a Prototype ticket | Charts a question to decide before anything is built, whether it settles in one session or many, as a map of Research, Prototype, Grilling and Task tickets on GitHub, works the map's AFK frontier tickets in the background beside one HITL ticket, and closes the map with its answer and next steps | Approval of each new ticket and of the map's answer, then `/rflow:wayfinder <map>` for each next session and `/rflow:plan <map>` for each next step that needs one |

Run every flow from the main checkout, on the default branch. Branches are named from the first five words of the topic or title, and start from the default branch after a fast-forward from its remote. Each flow with a branch ships it through `rflow:finish`.

`rflow:review-code` starts one reviewer that answers every question asked, reporting only the findings its caller's signal bar names. `/rflow:implement` asks it for findings rated Blocker or High, every Standards breach and Spec miss, and a Low finding only when it has a `Fix`, while `/rflow:audit` asks for every severity. Implement runs at most two review rounds before it ships. Round 1 reviews the whole branch and round 2 only the commits of round 1's fixes. A finding blocks when it is a hard violation of a documented standard, a spec line the branch misses, rated Blocker or picked by you, and the loop fixes the fixable findings too, after its fixer confirms each finding against the evidence the review cites and drops the rest. Before shipping, the flow lists what it fixed and dropped and asks which leftover findings to fix, and your picks get one more round. Docs and setup branches ship without a code review.

Claude Code asks for approval each time a flow enters its worktree, because the worktree sits outside `.claude/worktrees/`. No permission rule skips that prompt, and declining it stops the flow.

`rflow:finish` removes the worktree once checks pass, before the pull request merges. The branch stays on the remote for review comments that come later.

## Settings written by setup

`/rflow:setup` merges [flows/setup/settings.json](flows/setup/settings.json) into `.claude/settings.json`, keeping the keys already there and letting the template win where both set one. It registers the `rflow` marketplace, enables `rflow@rflow`, and sets `disableBundledSkills: true`. That turns off Claude Code's bundled skills for everyone who works in the repo, so they stop taking up context. It merges [flows/setup/opencode.json](flows/setup/opencode.json) into `opencode.jsonc` when the repo has one and `opencode.json` otherwise, by the same rule, adding rflow to `plugins` so the repo is ready for OpenCode too, and loads `docs/development.md` into every OpenCode session through `instructions`. It also sets `experimental.subagent_depth` to 2, since OpenCode lets a subagent start another one only above the default depth of 1, and `wayfinder` can start an agent that starts its own.

Setup also copies [flows/setup/models.json](flows/setup/models.json) to `models.json` at the repo root. Each agent in `agents/` names a `tier`, being `fast`, `standard` or `deep`, and `models.json` names the model of each tier for Claude Code and for OpenCode. Edit it to change which model an agent runs on, such as an OpenCode provider other than OpenRouter. Without it, agents run on the session's model.

## Development

See [docs/development.md](docs/development.md) for the commands, standards and checks.

## License

MIT. The flows `implement`, `audit`, `retro` and `wayfinder`, and the practices `grilling`, `document-domain`, `document-decisions`, `diagnose-bugs`, `design-code`, `review-code`, `develop`, `write-pr`, `research` and `prototype`, are adapted from [Matt Pocock's MIT-licensed skills](https://github.com/mattpocock/skills), see [LICENSE](LICENSE).
