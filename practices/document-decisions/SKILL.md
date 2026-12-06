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

A decision earns an ADR when it is hard to reverse, came from a real trade-off between alternatives, and would surprise a future reader without its context. A fact that the docs reference places in an issue gets no entry, and most sessions record nothing, because a reader takes every entry as lasting and a temporary one misleads them.

The records are sound when every decision in force that passes these tests has one ADR that states it and why, and every ADR states a decision still in force. Put each conflict between the user's words, the ADRs and the code to the user as a question with your recommended answer, beside the session's other open questions rather than ahead of them. Propose each candidate decision to the user with the tests it passes, and write or rewrite its ADR only once the user agrees.

## ADRs

Each file is named `NNNN-slug.md`, numbered one past the highest in `docs/adr/`, with a slug that names the question rather than the answer so it stays true when the answer changes.

An ADR changes only once the user has settled the new decision, and the rewrite leaves every line true of it while keeping the decision it replaced in Considered Options with why it changed.

Follow `${CLAUDE_SKILL_DIR}/templates/adr.md`, leaving out any section that has no entries.
