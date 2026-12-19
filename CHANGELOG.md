# Changelog

## 1.8.2

- `rflow graph`, `rflow resolve --parent-label` and `rflow ticket --parent` read a parent's sub-issues through one paginated GraphQL query, the open ones for the first two and every one for `ticket`, so `graph` makes 1 GitHub call where it made 2 plus 1 for each blocked sub-issue, and the lines it prints stay the same. A sub-issue whose assignees, labels or blockers run past 100 now fails `graph` and `resolve --parent-label`, where before they succeeded, since one query reads at most 100 of each.

## 1.8.1

- Lifecycle in `references/tickets.md` holds five rules. A session claims only the issue it works, so a map, a Batch and a spec's tickets carry no claim. An issue is free to take in Todo with no assignee and no open blocker, and an issue you name is taken in any open status. A refused claim moves a flow to the next free issue, and asks you about `--take` only for an issue you named. A flow with nothing free lists each open sub-issue with its status, assignees and command. Any issue that waits on you, not only a Report, is released to Backlog. `rflow ticket` sets Todo after it links the parent and blockers, and a rerun sets Todo on a reused issue still in Backlog with no comment. When `rflow claim` loses to another login or its status write fails, it gives back the holders `--take` removed. `/rflow:implement` reads a ticket's parent, so a spec's ticket named alone routes to its spec, and `/rflow:investigate` and `/rflow:plan` read a Report's comments. ADR 0009 records that two sessions of one login claiming one issue at the same moment can both succeed. Before, the first session on a map or Batch could claim it for good, so every later session needed `--take`. A refused claim on a selected Report could lead you to approve `--take` against your own live session. A Batch with nothing free named the same Batch command again. A human who assigned themselves left the issue in Todo for flows to pick. A failed Todo write left a new issue in Backlog through every rerun, a new issue read free before its blockers were linked, and a failed or lost `--take` dropped the holders it removed.

## 1.8.0

- Flows use GitHub's native issue status to coordinate sessions. `rflow ticket` creates an issue in Todo. `rflow claim` refuses an issue anyone holds, your own login included, and sets In progress once it holds the issue, and `rflow claim --take` replaces the holder, which a flow runs only after you say so in that session. `rflow graph` prints each open sub-issue's status. Taking a Report from a Batch and choosing a map's Frontier select only Todo issues with no open blocker, and an issue you name directly is taken from Backlog or Todo. `references/tickets.md` gains a Lifecycle section that states each status, what it means and which `rflow` command sets it. `rflow release` also sets Backlog, so a Report that waits on you shows as waiting on GitHub and no flow takes it until you move it back to Todo. `/rflow:implement` claims the spec or lone ticket it ships before opening its worktree, and GitHub moves the spec and each ticket its pull request closes to In review when the pull request opens. Before, the assignee alone decided what a flow could take, so two of your sessions could take one issue and GitHub showed no progress.

## 1.7.0

- A Batch groups the Reports one run of a flow or skill filed together in one repo, bug and request mixed, and carries no report label. Ticket publishing makes it whenever it publishes more than one Report in one repo at once, and its Found during section names the flow or skill. `/rflow:investigate` and `/rflow:plan` given a Batch take the first open Report of their label with no assignee and no open blocker without asking, and name the command for the Batch's next Report after resolving one. `references/tickets.md` gains a Routing table, and every flow given an issue it does not take names the command from it and stops before claiming anything or opening a worktree. Before, an audit or retro made one Batch per report label, a flow asked you to pick a Report, and each flow listed its own wrong inputs.

## 1.6.3

- `/rflow:audit` reads the files a git ref or range changed, where a single ref covers the files changed on `HEAD`'s side since the two diverged along with uncommitted and untracked files, and `A..B` those changed between `A` and `B`, and its Batch names the scope you gave as well as the commit it read the files at. `/rflow:audit` and `/rflow:retro` look for known findings by searching each finding's topic across every issue state, so they read only the issues that match. Before, an audit given a ref dropped the ref, and both flows checked known findings through plain `gh issue list`, which shows the 30 newest open issues and no issue closed as not planned, so a repo with more than 30 issues or a matching issue closed as not planned got a duplicate Report.

## 1.6.2

- The `developer` and `researcher` agents run on the `standard` tier, so a repo's `models.json` maps them to its mid-tier model, while `reviewer` stays on `deep` and `integrator` on `fast`. Before, `developer` and `researcher` ran on `deep`, spending the deep tier's price on the scoped build and lookups they do most, where a mid-tier model does the work at half the price and the deep tier stays on the reviewer whose judgment decides what gets fixed.

## 1.6.1

- `rflow:document-domain` and `rflow:document-decisions` state their bar before any step that writes, record a glossary term only when it names a concept the project models that a newcomer could mix up with its everyday use or another term, and record an ADR only for a decision that is hard to reverse, came from a real trade-off and would surprise a future reader. Each proposes a candidate to you with the test it passes and writes it only once you agree. The docs reference gives the facts about one piece of work to its issue until the work ships. `/rflow:plan`, `/rflow:wayfinder`, `/rflow:investigate` and `rflow:resolve-ticket` commit only a glossary term or ADR that passes its practice's bar, and a spec's Decisions line names an ADR or glossary term only when one records the decision. Before, each practice wrote an entry the moment its term or decision settled, the flows said to commit each glossary term and ADR as if some always existed, and the spec template asked every decision to name its record, so a session planning a scaffold proposed a glossary term and an ADR for what the scaffold holds.

## 1.6.0

- `/rflow:audit` and `/rflow:retro` publish each finding you pick as its own Report, and group the Reports of one report label in one repo under one Batch, a `type:batch` issue that closes with a resolution comment once its last Report closes. A run with one Report under a label in a repo, counted after known findings are dropped and same-cause picks merged, files it with no Batch. `rflow ticket --repo` takes `--parent` for a parent in that repo. `/rflow:investigate` and `/rflow:plan` take a Report, or a Batch whose open Reports with no assignee they offer for you to pick from, and work that one Report in the session. `rflow resolve --parent-label <label> --parent-body-file <file>` reads the closed issue's parent again when it carries the label and, once none of its sub-issues is open, posts the file on it and closes it, printing `parent=` and `parent_closed=`. A run again on an issue already closed still checks the parent, so two sessions closing the last two Reports at once, or a run cut short, still close the Batch. `rflow:resolve-ticket` passes `type:batch` for a Report, and a flow given a Batch with no open Reports, such as one whose Reports were closed by hand, closes it. A known finding is one that matches an open issue or an issue closed as not planned. `/rflow:implement` stops on a Batch and names the command for each of its open Reports with no assignee. `/rflow:audit` and `/rflow:retro` tell you to run each Report's command in a fresh session. When the finding waits on something only you can provide, `/rflow:investigate` publishes nothing and ships the docs it committed, as `/rflow:plan` does when a Report's outcome is still undecided, and each then leaves the Report open and unassigned through `rflow release <issue> <file>`, whose comment names what it waits on and can link the docs pull request, and which removes your assignment. `/rflow:setup` creates the `type:batch` label. Before, an audit filed up to two Reports holding numbered leads, a retro filed each bug pick as its own Report and the rest as one Report per owning repo, and one investigate or plan session worked several leads in one context.

## 1.5.3

- An OpenCode slash command whose flow sets `argument-hint` shows the hint first in its description, eg `/rflow:implement` reads `<ticket or spec issue number or URL> Implement an Implementation ticket...`, since OpenCode's command has no hint field and its slash menu cuts a description off at the popup edge. The registered skill keeps its own description. Before, the OpenCode plugin dropped `argument-hint`, so `audit`, `implement`, `investigate`, `plan` and `wayfinder` showed no hint in OpenCode.

## 1.5.2

- `rflow:write-pr`'s opening comment names only files the plugin ships. Before, it said the skill credits its Summary visuals in `CREDITS.md`, a file the plugin stopped shipping when `rflow:pr` became `rflow:pr-writing`.

## 1.5.1

- Each rflow agent starts on the model its tier names in the repo's `models.json`, because `rflow model <agent> <harness>` now reads the agent's tier and prints that model, or nothing when the repo has no `models.json` or it lacks the tier or harness. `references/models.md` has the practices that start agents run it and pass the printed value as `model`. Before, the orchestrator read both tiers with one `grep` and paired the lines with agents by position, and Claude Code's threaded `grep` printed them out of order in 11 or 12 of 20 runs, so 2 sessions started developers on haiku and an integrator on opus.

## 1.5.0

- `rflow:review-code` starts one `rflow:reviewer` per review, which answers every question asked in one context and reports only the findings its caller's signal bar names, keeping a section per question (ADR 0002, `docs/adr/0002-how-code-review-splits-its-agents.md`). `/rflow:implement` asks for findings rated Blocker or High, every Standards breach and Spec miss, and a Low finding only when it has a `Fix`, and runs at most two review rounds, where round 2 reviews only the commits of round 1's fix pass and confirms each round 1 finding resolved or dropped. Its fixer confirms each finding against its cited evidence before changing code and drops, with a reason, any finding it cannot confirm, and a dropped finding neither blocks nor counts as fixable. The findings you pick from the leftovers get one more round. `/rflow:audit` asks for every severity and starts one agent. Before, a review started one reviewer per question, so implement ran 5 reviewers and a fixer a round for up to 3 rounds plus 1, each round re-reviewing the whole branch, and audit ran 3 reviewers.

## 1.4.0

- `/rflow:audit` asks `rflow:review-code` its Bug, Design and Doc drift questions and publishes the picks as at most two Reports, one `report:bug` holding every picked bug lead and one `report:request` holding the rest. Each lead carries the finding as the reviewer wrote it, with its severity, evidence at file, line and ref, and sources, and the audit's last step says that running `/rflow:investigate` or `/rflow:plan` in the same session keeps the reviewers' reports in context. `rflow:review-code` defines all five review questions, being Standards, Design, Spec, Bug and Doc drift, asks the ones a caller names, and takes a scope as git refs or a list of files. Its Standards question points at the development guide and the docs reference, and `rflow:design-code` holds the deepening opportunity tests. `/rflow:investigate` diagnoses each lead of a bug Report in turn in one session and shapes the fixes of several leads as one spec, splitting off a lead that outgrows the session as its own bug Report and leaving out a lead whose diagnosis shows no broken behaviour. An audit lead read from files with uncommitted changes names its ref as the working tree on top of the checkout's commit, and a finding that the Bug question shares with another question goes to the bug Report. `/rflow:implement`'s review loop names no questions, so it now also asks the Bug and Doc drift questions. Before, the audit loaded a private file of `rflow:review-code` by path, `rflow:review-code` took only git refs, and each bug pick became its own Report taking its own session.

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
