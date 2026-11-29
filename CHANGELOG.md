# Changelog

## 0.16.0

- `rflow close` prints `worktree=<path>` when it removed one and `removed=<branch>`, and `rflow labels` prints `created=<label>`, so every command keeps to key=value lines on stdout. `labels` matches existing names and names given twice ignoring case, as GitHub does, and reads every page of labels.
- `rflow close` keeps a branch with unshipped commits when a path in the main checkout shares the branch's name, which it used to delete, and no longer counts a fork's merged pull request with the same head name. `rflow ship` skips such a fork's pull request too.
- `rflow open` refuses to start a branch afresh when origin cannot be reached, in place of starting one from the base while origin may hold its commits, and still resumes a local branch then.
- `rflow ship` reads the checks only once the pull request shows the pushed commit, tries a failed `gh` call again in place of reporting failed checks and stops naming `gh` after three failures in a row, and fails on a cancelled check, which it used to pass.
- `rflow ticket` reuses the open issue whose title holds a backslash in place of opening a second one, and `rflow resolve` reports an issue it cannot read in place of calling it closed, and posts no second comment when a run again follows a failed close.
- `rflow graph <issue>` replaces `rflow frontier`, printing `open=<n>` and then every open sub-issue with its open blockers, assignees, labels and title, so `implement` reads a spec's tickets and their blocking edges from it, and `wayfinder` takes the frontier from it as the tickets with no open blocker and no assignee. It counts a sub-issue without a dependencies summary as unblocked, reads blockers only for sub-issues GitHub counts as blocked, and reads sub-issues and blockers 100 to a page, as `rflow ticket` now does too.
- `rflow claim <issue>` assigns an issue to the gh user, reads it again to catch another login assigning it at the same time, and refuses an issue another login holds. `resolve-ticket` claims through it.
- `rflow merge <branch> [--trailer <trailer>]...` merges a branch into the current worktree with `--no-ff` and commits it with each trailer, or prints `conflict=<path>` per conflicted file and fails, leaving the merge for a run again once settled. The `integrator` agent merges through it, and its merge commits no longer keep git's `# Conflicts` comments.
- The plugin's description no longer mentions a local merge, since every flow ends in a pull request.
- `prototype` pushes its branch with `rflow ship --no-pr`.
- `references/commands.md` holds how flows call `rflow` and `gh`, being how ticket and user text is quoted, how free text goes through a file outside the repo, and what to do when a command fails. Every flow, practice and agent that calls either command reads it, so `start` and `finish` drop their own Failure sections, and `plan`, `wayfinder`, `audit`, `implement`, `finish`, `resolve-ticket` and `write-tickets` drop the rules they restated.

## 0.15.0

- Flows open their worktree through the `start` practice, the inverse of `finish`, so `plan`, `implement`, `investigate`, `wayfinder`, `setup` and `resolve-ticket` share one copy of the open step and each stops when `rflow open` or `rflow status` fails.
- `wayfinder` describes itself as deciding any question before anything is built, from one choice settled in a session to fog that takes many, with examples such as which library to adopt, whether an idea is worth building and what to migrate to.

## 0.14.1

- `investigate` closes the way `plan` does, and works again, since its last step read `references/handoff.md`, which 0.14.0 removed. After the diagnosis it shapes the fix as one Implementation ticket or a spec with the user, ships the docs with `finish`, publishes the issues with `write-tickets`, and resolves the bug report through `resolve-ticket` when it is a Report.

## 0.14.0

- Manual work that only the user can do, such as creating a secret the code reads or a step after the merge, is a HITL Task with no parent, linked to the spec or Implementation ticket by a blocking edge, so a spec still holds only AFK Implementation tickets. `plan` publishes these Tasks beside the work, and the Task type now covers manual work that a pull request waits on. ADR 0003 records the decision.

## 0.13.0

- `/rflow:setup` is rewritten for the current doc layout and works again, since it called the `rflow settings`, `rflow docs` and `rflow open --no-tracker` commands that the script no longer has. It merges `.claude/settings.json` and `opencode.json`, whose `instructions` now load `docs/development.md` into OpenCode, copies `models.json` to the repo root, writes `docs/development.md` through `document-development`, adds a `## rflow` section to `CLAUDE.md` that points at the development guide, glossary and ADRs, and creates the labels. It no longer writes `docs/agents/`, the `## Agent skills` block, `docs/research/` or `docs/misc/`, and its settings template no longer allows `/tmp/rflow`.
- Each agent names a `tier` in its frontmatter: `developer`, `researcher` and `reviewer` are `deep`, and `integrator` is `fast`. `develop`, `research` and `review-code` start each agent with the model `models.json` names for its tier and harness, following `references/models.md`, and leave the model unset in a repo without `models.json`.
- `setup` is no longer adapted from Matt Pocock's skills.
- OpenCode loads rflow from a local directory again, since `package.json` now names `opencode/plugin.js` in `exports` and the stale root `index.js`, which OpenCode loaded in its place and which registered nothing, is gone.

## 0.12.0

- `/rflow:implement <ref>` replaces `/rflow:implement-ticket` and `/rflow:implement-spec`. It builds any issue that ships its own pull request, being an Implementation ticket with no parent or every open ticket of a spec, through `develop` on one branch named by the issue's kind. For any other issue, such as a ticket in a spec, it stops and names the issue that ships it. It reviews with `review-code` in its own step, which replaces `references/review-loop.md`, and each round's fixes go to one subagent in the worktree, for a ticket as for a spec. `tweak-pr` still names the removed reference. The exploration subagent step and the `rflow sync` call, which named no `rflow` command, are gone, and the flow reads issues with `gh` only.

## 0.11.0

- `develop` starts one `rflow:developer` agent per ticket whenever the calling flow asks for one, briefed from `agent-ticket.md`. A developer that runs alone builds in the current worktree. Developers that run beside each other each get a worktree from `rflow open --base <current branch>`, and once each reports, `develop` merges its branch back with `--no-ff`, runs the full suite and removes the branch with `rflow close`. A subagent takes a merge only when it conflicts. The developer holds the test rules and the slice loop, runs each slice's checks from `docs/development.md` in place of typechecking, and returns each acceptance criterion with its test.
- `implement-spec` calls `develop` for each frontier ticket, naming the `Ticket:` and `Spec:` trailers for its merge commit. `implement-ticket` and `tweak-pr` call `develop` for one developer in their own worktree.
- `rflow open --base <branch>` starts a new branch from a local branch in place of the default branch.
- `rflow close` also removes a branch whose commits are all on the branch of the worktree it runs in.

## 0.10.1

- `design-code` holds `tests.md` and `mocking.md`, which moved from `develop`. `develop` calls `design-code`.

## 0.10.0

- `write-tickets` publishes Research, Prototype and Task tickets from `research.md`, `prototype.md` and `task.md` templates, so every ticket type in `tickets.md` has a template.

## 0.9.0

- `write-tickets` publishes Grilling tickets from a `grilling.md` template, whose body holds the question, the context that bounds its answer and the criteria a decision must meet. The decision itself goes in the resolution comment.

## 0.8.0

- `code-review` starts each of its questions as an `rflow:reviewer` agent, which reads the scope with Read, Grep, Glob and Bash only and returns at most 10 ranked findings, or the report shape its brief asks for.
- `research` starts each of its questions as an `rflow:researcher` agent, which answers from primary sources with Read, Grep, Glob, Bash, WebFetch and WebSearch only and returns cited findings in the report shape its brief asks for. `research` briefs each one from `agent-question.md`, which now holds the research notes template in place of `template.md`.
- `code-review` replaces its Smells question with Design, which checks the scope against the principles in `code-design` as well as its twelve smells.
- The OpenCode plugin registers every agent in `agents/` as a subagent under the same `rflow:<name>` id, denying every tool its `tools` list leaves out. On an OpenCode without the V2 agent domain it logs one line and registers the skills as before.

## 0.7.0

- One install delivers everything. rflow has no `mattpocock-skills` dependency in either harness and holds its own copies of the 13 skills it references, each with a header naming its upstream path, commit, licence and rflow's changes. The other 14 skills of that package are no longer installed by rflow. Claude Code users update rflow in every project that has it, then run `claude plugin prune` to remove the old dependency, so that each model-invoked skill is active once. The update comes first because prune lists `mattpocock-skills` while a project-scope install of rflow 0.6.0 still uses it. OpenCode users have nothing to clean up, since the old package goes away on update.
- Model-invoked skills that flows call are now practices in `practices/`, beside the flows in `skills/`. They are `grilling`, `domain-modeling`, `diagnosing-bugs`, `codebase-design`, `code-review`, `tdd`, `pr`, `research`, `prototype`, `writing-for-agents` and `finish`. Each keeps an `rflow:<name>` id, and flows call them by that id.
- `/rflow:to-spec` and `/rflow:to-tickets` are flows you type at handoff, and handoff names them.
- `/rflow:setup` prepares a repo in one go with no second command. It always writes the GitHub tracker doc and the single-context domain doc to `docs/agents/`, writes the `## Agent skills` block, and states both choices in its pull request.
- `setup` no longer registers the `mattpocock` marketplace. Repos already set up keep that key and their `docs/agents/` files, and neither needs any change.
- The OpenCode plugin registers only `rflow:<name>` skills, and its rewrite table loses both rows for Pocock's skill names.

## 0.6.0

- rflow runs in OpenCode 2.1 or later, tested against 2.1.4, through one entry in `opencode.json` `plugins`. The OpenCode plugin registers every rflow skill as `rflow:<name>` and every skill Matt Pocock's Claude plugin manifest lists as `mattpocock-skills:<name>`, installs his skills automatically at the same `^1.3` range, and gives each user-invoked skill a slash command of the same name that passes the typed text on as its arguments. Skills keep Claude Code's wording, and the plugin rewrites the Claude-only sentences and `${CLAUDE_PLUGIN_ROOT}` and `${CLAUDE_SKILL_DIR}` for OpenCode as it registers them. Flows move the session into and out of their worktrees with `session_move`, and `implement-spec` runs background implementer subagents in worktrees under `.claude/worktrees/`. On an older OpenCode the plugin logs one line and stays inert.
- `setup` merges its OpenCode template into `opencode.json` beside `.claude/settings.json` in either harness and commits both, and `rflow settings` picks the target file from the template's name, keeping existing keys and `plugins` entries.
- `package.json` and `.claude-plugin/plugin.json` share one version, and CI runs `npm install && node --test` as a fourth check.

## 0.5.0

- `wayfinder` charts an effort too big for one session as a map of decision tickets on GitHub with `/rflow:wayfinder <idea>`, then works the map's first frontier ticket, or the one you name, with `/rflow:wayfinder <map> [ticket]`. Charting, grilling and prototype sessions run in a docs worktree that ends in `finish`, research subagents post their research notes as the ticket's resolution comment, and a prototype lives on a `prototype/` branch that is pushed and never merged. The session that closes the last ticket closes the map and, for a spec destination, points you to `/rflow:grill <map>`.
- `rflow open` takes the branch types `feat fix docs chore prototype` from one list that its usage line also shows, and refuses a branch that already exists locally or on origin, naming `rflow reopen <branch>`. `rflow reopen <branch>` resumes such a branch from the main checkout. It prints the rflow worktree already holding it, adds a worktree on a local branch as it is with its unpushed commits, or adds one tracking origin for a branch only on origin. It refuses a branch checked out outside rflow's worktrees, and a branch found nowhere, naming `rflow open`.
- `grill` reads an issue number or URL topic with `gh issue view` before opening its worktree and names the branch after the issue title. For a map labelled `wayfinder:map`, it reads the resolution comments of the map's closed tickets and asks only what those decisions leave open.
- `rflow status` prints `commits=<n>`, the count of commits on the branch beyond the base, and `finish` removes a worktree whose branch has none without opening a pull request or merging.
- `grill`, `investigate` and `audit` commit each glossary term and ADR as it is written, so a crashed session loses nothing and the branch history follows the conversation. The handoff then commits only what remains.
- `rflow resolve [--not-planned] <issue> <file>` posts the file as a comment on a GitHub issue, then closes it as completed, or as not planned with `--not-planned`. It refuses a missing or empty file, an issue that is already closed and a tracker doc that does not name GitHub.
- `rflow frontier <parent>` lists a parent issue's frontier through one paginated call to its GitHub sub-issues. It prints `open=<n>`, the count of open children, then `<number> <type>` for each open child with no open blocker and no assignee, in sub-issue order, where `<type>` is the suffix of its `wayfinder:` label or `-` when it has none.
- `setup` runs the new `rflow labels` when the tracker is GitHub, which creates whichever of `wayfinder:map`, `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling`, `wayfinder:task`, `bug`, `enhancement` and `ready-for-agent` the repo lacks and leaves existing labels as they are. Its settings allow `WebSearch`, `WebFetch`, reading and editing under `/tmp/rflow/` and `gh issue view`, so research subagents run without a prompt per web call, and `rflow settings` now unions arrays, keeping your existing rules, where it used to replace them whole.

## 0.4.0

- `tweak-pr` makes the code changes and requirement changes your guidance asks of an open GitHub pull request on its own branch, shows each with the spec line or standard it rests on and the seam it is tested at, shows the spec and ticket lines a requirement change rewrites, including a ticket's parent spec and sibling tickets, and the glossary terms and ADRs it renames or reverses, before you confirm, edits them in place, commits the glossary and ADR edits before the code, reviews the whole pull request and pushes to it with `finish`.
- `rflow open head` opens a worktree on a same-repo open pull request's own branch, tracking `origin`, after fast-forwarding the default branch. It refuses a pull request that targets another branch. An existing local branch or rflow worktree catches up to `origin` or keeps its unpushed commits, and one that has diverged, or a branch checked out outside rflow's worktrees, is refused.

## 0.3.0

- `audit` sweeps a path, an area, a git ref or the hot spots that `rflow hotspots` ranks for bugs, deepening opportunities and doc drift, then logs the findings you pick as tickets.
- `grill` and `investigate` label every ticket they publish `bug` or `enhancement` through the tracker's label operation, beside `ready-for-agent`.

## 0.2.1

- `setup` merges its settings with `rflow settings`, which leaves a `.claude/settings.json` that is not valid JSON as it was and stops when `jq` is missing. The merge used to empty the file in both cases.
- Flows stop when the session does not reach its worktree, as when the EnterWorktree prompt is declined, where they carried on in the main checkout.

## 0.2.0

- `scripts/rflow` replaces the four worktree scripts, with tests and CI.
- `implement-ticket` and `implement-spec` review in a loop until nothing blocks, and `finish` only ships.
- `review-pr` works with any `gh`, where it needed `gh pr checkout --worktree` from gh 2.98.0, and no longer needs the tracker.
- `finish` waits for checks that have not registered yet, leaves the worktree before a local merge, and resolves local tickets in the `**Status:**` form that `to-tickets` writes.
- The first flow after a merged setup pull request fast-forwards before it looks for the tracker.
- Flows refuse to start when the main checkout is off the default branch.
- Ticket titles and pull request bodies reach the shell without breaking on quotes or running `$(...)`.

## 0.1.0

- First release: `setup`, `grill`, `investigate`, `implement-ticket`, `implement-spec`, `review-pr` and `finish`.
