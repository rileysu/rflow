---
name: document-domain
description: Document what the project's terms mean in docs/glossary.md. Use when discussing codebase terminology, or when writing or editing docs/glossary.md.
---

<!-- Adapted from mattpocock/skills skills/engineering/domain-modeling/SKILL.md and GLOSSARY-FORMAT.md at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow narrows the skill to the glossary in docs/glossary.md, moves ADRs to document-decisions, replaces GLOSSARY-FORMAT.md with a template, leaves out agents/openai.yaml, and adds a term only when it passes the glossary bar and the user agrees to it. -->

# Document Domain

The glossary holds what the project's words mean, so that an agent or person can work in the repo without the conversation that settled them.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` and `${CLAUDE_PLUGIN_ROOT}/references/docs.md` if you haven't already.

## Goal

A term earns a glossary entry when it names a concept the project models and a newcomer could mix it up with its everyday use or with another term, as in Evans's ubiquitous language. A fact that the docs reference places in an issue gets no entry, and most sessions record nothing, because a reader takes every entry as lasting and a temporary one misleads them.

The glossary is sound when each concept it holds has one term, used the same way in the docs, the code and the conversation, and every glossary definition matches the code.

Probe the boundaries between concepts with concrete scenarios until the user is precise about them. Put each conflict between the user's words, the docs and the code to the user as a question with your recommended answer, beside the session's other open questions rather than ahead of them. Propose each candidate term to the user with the test it passes, and add or update its entry only once the user agrees.

## Glossary

A term gets one canonical name, with its synonyms listed to avoid. A definition is one or two sentences that could stand in for the term, naming the broader kind of thing it is and the trait that sets it apart from related terms, as in "A Shipment is a set of Orders sent together to one address". A trait is a rule when a thing without it would still go by the term, and words like must, only, at most or once usually mark one.

Follow `${CLAUDE_SKILL_DIR}/templates/glossary.md`.
