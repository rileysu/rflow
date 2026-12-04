---
name: retro
description: Read the current session for moments where the agent struggled, then publish the environment fixes the user picks as one Batch per report label and owning repo, or as a Report when a label has one pick.
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/retro/SKILL.md at 255351f. MIT License, Copyright (c) 2026 Matt Pocock. rflow reads only the current session, including its compacted and subagent turns from the saved transcript, folds the seven categories into six ordered by how often primary sources find each behind a failed session, points to the docs reference in place of the Files and Implementation vs Review sections, has each candidate quote its moment and pass the could-find and would-look test, matches the pick list against known issues, publishes the picks as Batch tickets in the repo that owns each fix, or as a Report for a lone pick, leaves a fix no repo owns to the user, and leaves out the writing-for-agents call and agents/openai.yaml. -->

# Retro

A retro reads the current session for moments where the agent struggled and publishes the environment fixes the user picks as Batch tickets or Reports, so that a session's lessons become tracked work instead of ending with it. The environment is the docs, steering files, automated checks and tools an agent works with, apart from the product code the session changed. A finding is a claim rather than a diagnosis, so the retro stops at what the session already shows and leaves substantiating it to the flow that takes up the finding. The retro runs inline with no subagents and writes no tracked files, so it runs in the current checkout with no worktree.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/tickets.md`, `${CLAUDE_PLUGIN_ROOT}/references/commands.md` and `${CLAUDE_PLUGIN_ROOT}/references/docs.md` if you haven't already.

## Session

The session is everything this conversation did, including turns that compaction summarised and the work of each subagent it started, which reach this context only as summaries. Read those parts from the harness's saved transcript of this session, since a candidate quotes the moment itself rather than a summary of it.

## Categories

| Category | Session sign | Fix lands in |
| --- | --- | --- |
| Information access | Guessed or asked about something the repo lacks, could not see logs, the UI or a service, or pieced a multi-step procedure together by hand | The doc `docs.md` assigns the fact to, a script, CLI or MCP server, or a repo skill for an agent-only procedure |
| Automated check | A mistake a tool could catch, claimed done when it was not, broke a rule with no exceptions, or a check exists that nothing runs | Lint, test or CI config listed under Enforced by tooling in the development guide, or a hook or deny rule in the harness config |
| Tool economy | Repeated or very large tool calls, unused tools or skills in context, or repeated permission prompts | The tool's flags or output, an allowlist, or an agent's model tier |
| Steering | A loaded line was ignored, over-applied, contradicted, pointed at a missing file or restated what the code shows | The line is deleted or moved to the doc that owns the fact |
| Standard | The review missed a judgement-call mistake, or the user corrected the same call | Standards in the development guide, with a mechanical violation going to Automated check instead |
| Navigation | Repeated searching for a fact that is in the repo | A pointer to a doc, or an Architecture line in the development guide |

## Candidates

A candidate is one session sign and the fix that would have prevented it. It quotes the moment in the session it came from, being a tool call, its output or a user message, and a candidate that no moment traces to is dropped, since a retro that invents struggles files work nobody needed.

Each fix passes the test "could the agent find this by reading the repo, and would it go and look". A fix that fails either half, such as a fact in a doc that nothing points to, is reshaped until it passes, such as by adding the pointer or by becoming a check that runs without being looked for.

A candidate claims broken behaviour when a tool, script or check in the environment did something other than what its docs or tests say, and any other candidate is a request. Its owning repo is the repo that owns its fix, by the rule in the Reports section of `tickets.md`. A fix to a file no repo tracks, such as a user-scope steering file or setting, has no owning repo, so the pick list shows it as an edit for the user to make and the retro never publishes it.

## Process

1. Read the session for candidates in every category. Done when each candidate has its category, quoted moment, fix, owning repo and whether it claims broken behaviour.

2. Match each candidate against the known findings of its owning repo, as the Reports section of `tickets.md` defines them. Done when each candidate has its matching issue number, Batch line or none.

3. Show the pick list in chat, numbered by category in the order of the table and in severity order within one, where severity is what the struggle cost the session, a wrong result over lost turns over lost tokens. Each line gives the title, the quoted moment in one line, the fix and where it lands, the owning repo, bug or request, and any match. Ask the user which numbers to publish. Done when the user has named their picks, and when they pick none, report that the retro published nothing and stop.

4. Call the Skill tool with `rflow:write-tickets` to publish the picks as Batches and Reports found during a retro of the session that worked on the issue, pull request or branch it names, each with every label the Labels section of `tickets.md` gives a Report or Batch. The picks split into Batches and Reports by the rule in the Reports section of `tickets.md`. Done when each Batch and Report has printed its issue number.

5. Report each issue's repo, number and title, and the command for each finding, run from a checkout of that repo. A Batch line runs as `/rflow:investigate <batch> <n>` for `report:bug` and `/rflow:plan <batch> <n>` for `report:request`, where `<batch>` is the Batch's issue number and `<n>` its finding number. A Report runs as `/rflow:investigate <report>` for `report:bug` and `/rflow:plan <report>` for `report:request`. Tell the user to run each command in a fresh session. Done when every published finding is listed with its command and the user has been told to run each in a fresh session.
