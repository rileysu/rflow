---
name: document-decisions
description: Document why each hard decision in force went the way it did, as architecture decision records in docs/adr/. Use when a hard-to-reverse decision is settled or changed, or when writing or editing an ADR in docs/adr/.
---

<!-- Adapted from mattpocock/skills skills/engineering/domain-modeling/ADR-FORMAT.md at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow moves ADRs into their own skill, keeps only decisions in force, and replaces the format file with a template. -->

# Document Decisions

Each ADR in `docs/adr/` records why one hard decision went the way it did, so that an agent or person can work in the repo without the conversation that settled it.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/docs.md` if you haven't already.

## Goal

The records are sound when every hard decision in force has one ADR that states it and why, and every ADR states a decision still in force. Put each conflict between the user's words, the ADRs and the code to the user as a question with your recommended answer, beside the session's other open questions rather than ahead of them. Write or rewrite an ADR the moment its decision is settled.

## ADRs

An ADR is worth writing only when the decision is hard to reverse, would surprise a future reader without its context, and came from a real trade-off between alternatives. Each file is named `NNNN-slug.md`, numbered one past the highest in `docs/adr/`, with a slug that names the question rather than the answer so it stays true when the answer changes.

An ADR changes only once the user has settled the new decision, and the rewrite leaves every line true of it while keeping the decision it replaced in Considered Options with why it changed.

Follow `${CLAUDE_SKILL_DIR}/templates/adr.md`, leaving out any section that has no entries.
