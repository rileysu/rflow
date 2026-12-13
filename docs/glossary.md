# rflow

Worktree flows and the practices they call, one install holding both, with each flow running one piece of work, in its own worktree when that work changes the repo.

## Language

**Flow**:
A user-invoked rflow skill that runs one piece of work, in its own worktree when that work changes the repo.
_Avoid_: Command, workflow, pipeline

**Practice**:
A model-invoked rflow skill that flows call for one way of working or one shared step, such as test-driven development or shipping a worktree.
_Avoid_: Primitive, helper, sub-skill

**Utils**:
A user-invoked rflow skill that runs outside the flow model, doing work that changes no repo and ships no pull request.
_Avoid_: Utility, tool, script

**Harness**:
The program that runs the flows, being Claude Code or OpenCode.
_Avoid_: Host, runtime, client, agent

**Tier**:
The model class an rflow agent's file names, being `fast`, `standard` or `deep`, which the worked-on repo's `models.json` maps to one model per harness, so an agent runs on its tier's model.
_Avoid_: Model size, level, grade

**Audit**:
A flow that sweeps a scope of the repo for findings through the bug, design and doc drift review questions, and logs the ones the user picks to the issue tracker as Reports.
_Avoid_: Sweep, survey, scan

**Retro**:
A flow that reads the current session for moments where the agent struggled and logs the environment fixes the user picks to the issue tracker as Reports, each in the repo that owns its fix.
_Avoid_: Retrospective, postmortem, session review

**Batch**:
An issue, labelled `type:batch`, that holds as sub-issues the Reports one run of a flow or skill filed together in one repo.
_Avoid_: Audit parent, epic, tracking issue, dashboard

**Claim**:
The assignee a session sets on an issue before working it, so that every other session skips the issue until it closes or is released.
_Avoid_: Lock, reservation

**Environment**:
The docs, steering files, automated checks and tools an agent works with in a repo, apart from the product code a session changes.
_Avoid_: Setup, tooling, harness

**Memory**:
One note an agent's harness keeps across sessions, being a topic file in Claude Code's per-project auto memory directory, indexed by a line in its `MEMORY.md`.
_Avoid_: Auto memory, memory file, note

**Finding**:
One problem a reviewer reports in an audit or a code review, or a retro reports from a session, carrying a location, a severity and the evidence its question demands.
_Avoid_: Issue, problem, defect, lead

**Review question**:
One aspect of a scope that a code review or an audit asks one reviewer to judge, being Standards, Design, Spec, Bug or Doc drift, each defined once in the review-code practice.
_Avoid_: Check, lens, category

**Blocking finding**:
A finding that the implement flow gives a fix pass to fix before it ships the branch, being a hard violation of a documented standard, a spec line the branch misses, any finding rated Blocker, or a finding the user picks to fix.
_Avoid_: Must-fix

**Fixable finding**:
A finding that does not block but that the implement flow also gives a fix pass, since its report names exactly one obvious change, inside the files the branch changed, that resolves it.
_Avoid_: Trivial finding, quick fix, nit

**Review round**:
One code review in the implement flow's loop and the fix pass that follows it, where the first round reviews the whole branch and each later round reviews only the commits of the fix pass before it.
_Avoid_: Iteration, pass, cycle

**Hot spot**:
A file among those changed most often in recent history, and the default scope of an audit.
_Avoid_: Churn, busy file

**Tweak**:
A flow that makes the changes the guidance asks of an open pull request, editing each issue, glossary term and ADR that states a requirement or decision it changes.
_Avoid_: Amend, patch, revise

**Guidance**:
The user's words naming what to change in a pull request.
_Avoid_: Feedback, comments, instructions

**Spec source**:
An issue that states what a pull request must do, being a spec or ticket it implements or an issue it closes, or its body when it names none. A pull request can have several.
_Avoid_: Requirement source, requirements

**Guarantee**:
An outcome that a script, plugin, fixture, flow or practice promises its caller in a given state, such as a line `scripts/rflow` prints, the git or GitHub state it leaves, a refusal that protects work, or a flow stopping on an open map, whether or not its docs state it.
_Avoid_: Behaviour, contract, feature

## Finding categories

**Bug**:
A finding where behaviour differs from what the code, its tests or its docs intend, shown by a red feedback loop, a quote of the intent it breaks, or the output of a command that already exists.
_Avoid_: Defect, error

**Deepening opportunity**:
A finding where a shallow module, a leaking seam or a missing seam could be refactored into a deep module, shown by the deletion test.
_Avoid_: Structural issue, tech debt, refactor candidate

**Doc drift**:
A finding where a doc contradicts the code or another doc, shown by quoting both sides.
_Avoid_: Doc inconsistency, stale docs

## Change kinds

**Code change**:
A change the guidance asks for that leaves the spec source as it is.
_Avoid_: Fix, adjustment, small change

**Requirement change**:
A change the guidance asks for that rewords, contradicts or adds to what the spec source asks for.
_Avoid_: Spec change, scope change, follow-up, addition

## Wayfinding

**Wayfinder**:
A flow that charts a question too big for one session of deciding as a map of decision tickets, then resolves them across sessions until the user agrees the answer and the next steps it leads to.
_Avoid_: Planner

**Map**:
The parent issue, labelled `type:map`, that indexes one wayfinder effort, naming its destination and notes and listing the decisions made so far, the fog and what is out of scope.
_Avoid_: Epic, plan, roadmap

**Destination**:
The one question a map exists to answer, phrased so that its answer is a set of decisions rather than a deliverable. It is reached when the user agrees the answer is recorded with every decision it needs, including its next steps.
_Avoid_: Goal, outcome, target, deliverable

**Decision ticket**:
A Research, Prototype, Grilling or Task ticket, holding one question to answer or one piece of manual work an answer waits on, with or without a map as its parent.
_Avoid_: Story, implementation ticket

**Frontier**:
The decision tickets of a map that are open, in Todo and blocked by no open ticket.
_Avoid_: Backlog, queue, ready list

**Fog**:
The questions a map can tell are coming but cannot yet phrase sharply enough to ticket, or that wait on an open ticket.
_Avoid_: Unknowns, TBD

**Research notes**:
The cited facts research gathers to answer one Research ticket, posted as its resolution comment.
_Avoid_: Findings, research results

**Resolution comment**:
The closing comment on an issue that records why it closed, such as a decision ticket's answer or a map's summary.
_Avoid_: Answer, summary, closing note

**Prototype branch**:
A branch holding a throwaway prototype that a Prototype ticket's resolution comment links to, pushed and never merged.
_Avoid_: Spike, experiment branch
