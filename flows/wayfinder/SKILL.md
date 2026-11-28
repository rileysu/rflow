---
name: wayfinder
description: Chart an effort too big for one session as a map of Research, Prototype, Grilling and Task tickets on GitHub, work the map a session at a time until the way to its destination is clear, then hand off to plan. Also resolves one such ticket with no map.
argument-hint: <idea | map | ticket>
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/wayfinder/SKILL.md at 7739eae. MIT License, Copyright (c) 2026 Matt Pocock. rflow moves resolving each ticket type into practices/resolve-ticket so tickets also resolve outside a map, ends every map at /rflow:plan, which closes it, drops the Notes override and the in-place destination, holds only Research, Prototype, Grilling and Task tickets, creates tickets only for the frontier with the user's approval, runs every AFK frontier ticket in the background beside at most one HITL ticket, adds superseding a closed decision and grilling a stalled map's fog, and publishes through rflow:write-tickets and scripts/rflow. -->

# Wayfinder

A loose idea has arrived, too big for one session of deciding and wrapped in fog, so the way to its **destination** is not yet visible. Wayfinding charts that way as a **map** on GitHub and works its tickets a session at a time until nothing is left to decide, then `/rflow:plan <map>` turns the map into work and closes it.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` and `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` if you haven't already.

## Argument

`$ARGUMENTS` holds an idea, a map or a ticket. Ask for one if it is empty. A number or issue URL is an issue, and any other text is an idea. Read an issue with `gh issue view '<number>' --json title,body,labels`, with the number cut down to digits, and read its parent's number and labels with `gh api 'repos/{owner}/{repo}/issues/<number>/parent'`, which fails for an issue with no parent.

- An issue labelled `type:map` is worked as in [Work the map](#work-the-map).
- A Research, Prototype, Grilling or Task ticket is resolved as in [Work the map](#work-the-map) when its parent carries `type:map`, and otherwise by calling the Skill tool with `rflow:resolve-ticket` alone, reporting its answer.
- An issue that ships code, being labelled `type:implementation`, `type:spec` or `kind:`, belongs to `/rflow:implement`, and a Report to the flow its label routes to, so name that flow and stop.
- Any other issue or text is an idea to [chart](#chart-the-map).

## Plan, don't do

Every ticket on a map answers a question or unblocks one, and the map is done when nothing is left to decide. A map holds no Implementation ticket, Notes never permit building, and a Task that delivers part of the destination is mis-typed. The pull to build is the sign that the edge of the map is reached and `plan` comes next.

## The map

The map is an index, not a store. Each decision lives in its ticket's resolution comment, and the map holds only a one-line gist and a link, so a session loads the map whole and opens tickets only when it needs their detail. Refer to every map and ticket by its title with its link inside, never by a bare number.

Its body follows the map template of `rflow:write-tickets`. Only the main session edits it, reading it with `gh issue view '<map>' --json body --jq .body` right before each edit, since other sessions edit it too, then writing it with `gh issue edit '<map>' --body-file '<file>'`.

## Fog and scope

Ticket a question only when it can be stated sharply and worked now. A question that is still vague, or waits on an open ticket, stays in **Not yet specified** until a resolution clears it, so the map never plans past what it can see. Work beyond the destination goes in **Out of scope** and never graduates. A ticket that turns out to sit past the destination closes with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" resolve --not-planned '<ticket>' '<comment file>'` and leaves one line there.

## New tickets

Every new ticket, at charting or when fog graduates, is shown to the user with its title, type and session, and only the ones they approve are published, through the Skill tool with `rflow:write-tickets` and the map as parent. The rest return to the fog or go out of scope.

## Chart the map

1. Open a docs worktree as `rflow:resolve-ticket` describes, titled after the idea.
2. Call the Skill tool three times, for `rflow:grilling`, `rflow:document-domain` and `rflow:document-decisions`. Settle the destination first, since it fixes the scope, then grill breadth-first across the whole space for the frontier and the fog. Done when the user agrees the destination, the first tickets and the fog.
3. When the grill finds no fog, the effort fits one session of deciding, so call the Skill tool with `rflow:finish` and tell the user to type `/rflow:plan <idea>`.
4. Call the Skill tool with `rflow:finish`, then publish the map labelled `type:map` and its approved tickets through `rflow:write-tickets`.
5. Resolve the AFK tickets and update the map as in steps 3 and 4 of [Work the map](#work-the-map), then report as in its step 6. Charting resolves no HITL ticket, since the session has already spent its grilling on the chart.

## Work the map

One session works at most one HITL ticket, since two HITL sessions on one map ask the user what the other already settled.

1. Load the map body and run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" frontier '<map>'`. Warn the user about any docs pull request a resolution comment links that is still open, since a new worktree starts from the default branch without it.
2. Take the named ticket, or else every AFK frontier ticket and the first HITL one in frontier order.
3. Call the Skill tool with `rflow:resolve-ticket` for each AFK ticket, then for the HITL ticket. An AFK call returns once its work starts in the background, so the HITL ticket runs while it works. Wait for every AFK report and record each one.
4. Update the map for each resolution, being one line in Decisions so far, newly specifiable fog graduated into approved tickets and cleared from Not yet specified, open tickets the answer changes edited, and those it makes pointless closed as not planned.
5. When an answer shows a closed decision was wrong, propose a Grilling ticket that names it in Context. Once that ticket resolves, comment on the old ticket linking it and replace the old ticket's line in Decisions so far.
6. When `open=0` and fog remains, grill the fog breadth-first in a docs worktree titled after the map, with the three skills of step 2 of [Chart the map](#chart-the-map), until each patch becomes approved tickets or goes out of scope, then call the Skill tool with `rflow:finish`. When `open=0` and no fog remains, the way is clear. Done when you report the frontier and the next command, being `/rflow:wayfinder <map>` or `/rflow:plan <map>`.
