---
name: wayfinder
description: Decide a question before anything is built, from one choice to fog that takes many sessions, as a map of Research, Prototype, Grilling and Task tickets on GitHub, then work the map a session at a time until the user agrees its answer and next steps.
argument-hint: <idea | map | ticket on a map>
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/wayfinder/SKILL.md at 7739eae. MIT License, Copyright (c) 2026 Matt Pocock. rflow moves resolving each ticket and closing the map into practices/resolve-ticket, aims every map at a question rather than an outcome and closes it with the answer and its next steps once the user agrees, keeps the map's Notes but never lets them permit building, drops the in-place destination, holds only Research, Prototype, Grilling and Task tickets, creates tickets only for the frontier with the user's approval, runs every AFK frontier ticket in the background beside at most one HITL ticket, adds superseding a closed decision and charting a stalled map again, and publishes through rflow:write-tickets and scripts/rflow. -->

# Wayfinder

A question has arrived that needs deciding before anything is built, such as which library to adopt, whether an idea is worth building at all, what a feature should do, how many specs an outcome needs and what base they share, how a part of the system should be structured, or what to migrate to and in what order. 

Wayfinding charts it as a map on GitHub with the question as its destination, then works the map's tickets until the user agrees the answer, which is a set of decisions and the next steps they lead to. A small question closes after a session or two and one wrapped in fog carries on for many, so the map keeps every decision and what is still unknown between sessions. A map only decides, so anything that builds is a next step and never a ticket on it.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Argument

`$ARGUMENTS` holds an idea, a map or a ticket on a map. Ask for one if it is empty. A number or issue URL is an issue, and any other text is an idea. 

Read an issue with `gh issue view '<number>' --json title,body,labels`, and read its parent's number and labels with `gh api 'repos/{owner}/{repo}/issues/<number>/parent'`, which fails for an issue with no parent. A map carries `type:map`, and for a ticket on a map the map is its parent. Any other issue is not wayfinder's, so name its command from Routing in `tickets.md` and stop.

## The map

The map is an index of decisions. Each decision lives in its ticket's resolution comment and the map holds a one-line gist and a link, so a session loads the map whole and opens tickets only for their detail. Its body follows the map template of `rflow:write-tickets`. Only the main session edits it, never a background agent. Other sessions on the map edit it too, so read its body with `gh issue view '<map>' --json body --jq .body` right before each edit, and write it with `gh issue edit '<map>' --body-file '<file>'`.

## Fog and scope

Ticket a question only when it can be stated sharply and worked now. A question that is still vague, or waits on an open ticket, stays in Not yet specified until a resolution clears it, so the map never decides past what it can see. A question that does not bear on the destination goes in Out of scope and never graduates. Anything outside the map worth looking at on its own can become a Report, published through `rflow:write-tickets` once the user agrees.

Show every new ticket to the user with its title, type and session, and publish only those they approve, through the Skill tool with `rflow:write-tickets` and the map as parent. The rest return to the fog or go out of scope.

When a later answer shows a closed decision was wrong, propose a new Grilling ticket that names it in Context. Once that ticket resolves, comment on the old ticket linking it and replace the old ticket's line in Decisions so far.

## Resolving

Resolve every ticket this flow works on through the Skill tool with `rflow:resolve-ticket`, including the map, from the moment work on it begins.

## Process

1. Chart the map when the argument is an idea, or when `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" graph '<map>'` prints `open=0` and the decisions so far do not reach the destination, and otherwise go to step 3. Call the Skill tool with `rflow:start`, passing the type `docs` and a short idea or map title. Then call the Skill tool three times, for `rflow:grilling`, `rflow:document-domain` and `rflow:document-decisions`. For an idea, settle the destination first, phrased as a question whose answer is a set of decisions, since it fixes the scope. Then grill breadth-first across the whole space, or across what stands between a map's decisions and its destination, for the next tickets and the fog. A question the grilling could settle on the spot becomes a ticket too, so that every decision lives in a ticket's resolution comment and charting settles only the destination, the tickets and the fog. Commit any glossary term or ADR that passes its practice's bar, as it is written, so a session cut short still keeps its decisions. Done when the user agrees the destination, the tickets and the fog.

2. Call the Skill tool with `rflow:finish` to ship the docs, so each issue can name the docs pull request. For an idea, publish the map labelled `type:map` through `rflow:write-tickets`, then publish the approved tickets as in [Fog and scope](#fog-and-scope) and write the fog into the map. Done when every approved ticket is on GitHub and the map body holds the fog.

3. Choose this session's tickets, being the named ticket alone, or else every AFK ticket on the frontier and the first HITL one in its order. The frontier is each ticket that `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" graph '<map>'` prints that Lifecycle in `tickets.md` says is free to take. A session takes at most one HITL ticket, since two HITL sessions on one map ask the user what the other already settled. Done when the chosen tickets are listed.

4. Resolve each chosen ticket. Start every AFK ticket's work in the background first, so the HITL ticket runs while it works, and finish each AFK ticket's Record in `rflow:resolve-ticket` once its report arrives. Done when every chosen ticket is closed, or left open as resolve-ticket says.

5. Update the map for each resolution. Add its line to Decisions so far, propose the fog it makes specifiable as tickets as in [Fog and scope](#fog-and-scope) and clear what graduates from Not yet specified, edit the open tickets its answer changes, and close those it makes pointless as not planned. Done when the map body reflects every resolution.

6. When the decisions so far may reach the destination, show the user the one-line answer, its next steps and the decisions behind each. A wrong answer misleads every plan built on it, so close only on the user's explicit agreement, and treat doubt about whether the question is answered as fog. Once they agree, close each open ticket on the map as not planned, then the map. Done when the map is closed and you report its answer and next steps, or you report the frontier and `/rflow:wayfinder <map>`.
