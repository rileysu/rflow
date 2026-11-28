---
name: wayfinder
description: Chart a question too big for one session of deciding as a map of Research, Prototype, Grilling and Task tickets on GitHub, and work the map a session at a time until the user agrees its answer and next steps. Also resolves one such ticket with no map.
argument-hint: <idea | map | ticket>
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/wayfinder/SKILL.md at 7739eae. MIT License, Copyright (c) 2026 Matt Pocock. rflow moves resolving each ticket type into practices/resolve-ticket so tickets also resolve outside a map, aims every map at a question rather than an outcome and closes it with the answer and its next steps once the user agrees, drops the Notes override and the in-place destination, holds only Research, Prototype, Grilling and Task tickets, creates tickets only for the frontier with the user's approval, runs every AFK frontier ticket in the background beside at most one HITL ticket, adds superseding a closed decision and grilling a stalled map, and publishes through rflow:write-tickets and scripts/rflow. -->

# Wayfinder

A question has arrived that is too big for one session of deciding and wrapped in fog, such as how many specs an outcome needs, what common base they share or how a part of the system should be structured. Wayfinding charts it as a map on GitHub, with the question as its destination, and works its tickets a session at a time until the user agrees the answer. The answer is a set of decisions and the next steps they lead to. A map only decides, so anything that builds is a next step, never a ticket on it.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` and `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` if you haven't already.

## Argument

`$ARGUMENTS` holds an idea, a map or a ticket. Ask for one if it is empty. A number or issue URL is an issue, and any other text is an idea. Read an issue with `gh issue view '<number>' --json title,body,labels`, with the number cut down to digits, and read its parent's number and labels with `gh api 'repos/{owner}/{repo}/issues/<number>/parent'`, which fails for an issue with no parent.

- An issue labelled `type:map` is worked as in [Work the map](#work-the-map).
- A Research, Prototype, Grilling or Task ticket is resolved as in [Work the map](#work-the-map) when its parent carries `type:map`.
- An issue that ships code, being labelled `type:implementation`, `type:spec` or `kind:`, belongs to `/rflow:implement`, and a Report to the flow its label routes to, so name that flow and stop.
- Any other issue or text is an idea to [chart](#chart-the-map).

## The map

The map is an index, not a store. Each decision lives in its ticket's resolution comment, and the map holds only a one-line gist and a link, so a session loads the map whole and opens tickets only when it needs their detail. Refer to every map and ticket by its title with its link inside, never by a bare number.

Its body follows the map template of `rflow:write-tickets`. Only the main session edits it, reading it with `gh issue view '<map>' --json body --jq .body` right before each edit, since other sessions edit it too, then writing it with `gh issue edit '<map>' --body-file '<file>'`.

## Fog and scope

Ticket a question only when it can be stated sharply and worked now. A question that is still vague, or waits on an open ticket, stays in **Not yet specified** until a resolution clears it, so the map never decides past what it can see. A question that does not bear on the destination goes in **Out of scope** and never graduates. A ticket that turns out to sit past the destination closes with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" resolve --not-planned '<ticket>' '<comment file>'` and leaves one line there. Anything outside the map worth looking at on its own can become a Report, published through `rflow:write-tickets` once the user agrees.

## New tickets

Every new ticket, at charting or when fog graduates, is shown to the user with its title, type and session, and only the ones they approve are published, through the Skill tool with `rflow:write-tickets` and the map as parent. The rest return to the fog or go out of scope.

## Close the map

The map is done when the user agrees the destination is reached, and at no other time, since an empty frontier and fog can come before the answer or after it. A wrong answer misleads every plan built on it, so show the user the one-line answer, its next steps and the decisions behind each, and close only on their explicit agreement. Doubt about whether the question is answered is fog.

Close each open ticket as not planned and move the remaining fog to Out of scope, one line each saying the answer made it moot. Write the resolution comment to a file outside the repo, opening with the answer in one line, then the next steps, each a concrete action such as a topic for `/rflow:plan <map>` or no work at all, then a link per decision. Close the map with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" resolve '<map>' '<comment file>'`. Done when the map is closed and you report its answer and next steps.

## Chart the map

1. Open a docs worktree as `rflow:resolve-ticket` describes, titled after the idea.
2. Call the Skill tool three times, for `rflow:grilling`, `rflow:document-domain` and `rflow:document-decisions`. Settle the destination first, phrased as a question whose answer is a set of decisions, since it fixes the scope, then grill breadth-first across the whole space for the frontier and the fog. Done when the user agrees the destination, the first tickets and the fog.
3. Call the Skill tool with `rflow:finish`, then publish the map labelled `type:map` and its approved tickets through `rflow:write-tickets`.
4. Resolve the AFK tickets and update the map as in steps 3 and 4 of [Work the map](#work-the-map), then finish as in its step 6. Charting resolves no HITL ticket, since the session has already spent its grilling on the chart.

## Work the map

One session works at most one HITL ticket, since two HITL sessions on one map ask the user what the other already settled.

1. Load the map body and run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" frontier '<map>'`. Warn the user about any docs pull request a resolution comment links that is still open, since a new worktree starts from the default branch without it.
2. Take the named ticket, or else every AFK frontier ticket and the first HITL one in frontier order.
3. Call the Skill tool with `rflow:resolve-ticket` for each AFK ticket, then for the HITL ticket. An AFK call returns once its work starts in the background, so the HITL ticket runs while it works. Wait for every AFK report and record each one.
4. Update the map for each resolution, being one line in Decisions so far, newly specifiable fog graduated into approved tickets and cleared from Not yet specified, open tickets the answer changes edited, and those it makes pointless closed as not planned.
5. When an answer shows a closed decision was wrong, propose a Grilling ticket that names it in Context. Once that ticket resolves, comment on the old ticket linking it and replace the old ticket's line in Decisions so far.
6. When the decisions so far may reach the destination, offer to [close the map](#close-the-map). When `open=0` and the destination is not reached, grill what stands between the decisions and the answer breadth-first in a docs worktree titled after the map, with the three skills of step 2 of [Chart the map](#chart-the-map), until each patch becomes approved tickets, goes out of scope or completes the answer, then call the Skill tool with `rflow:finish`. Done when the map is closed, or you report the frontier and `/rflow:wayfinder <map>`.
