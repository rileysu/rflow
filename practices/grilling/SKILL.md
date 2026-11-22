---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases.
---

<!-- Adapted from mattpocock/skills skills/productivity/grilling/SKILL.md at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow adds this header and the round template in templates/round.md, and leaves out agents/openai.yaml. -->

# Grilling

Interview the user relentlessly until you reach a shared understanding.

This should be mapped as a design tree where every decision branches into other decisions that hang off it or is a leaf. Once all decisions in the tree are resolved, there is a shared understanding.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Decision Tree

Construct a decision tree through choosing impactful questions which branch the decision tree at the highest levels. There is no need to construct every branch initially so lazily generating after answers is permissible as long as all relevant aspects about impact and question choice are taken into account to effectively grill the user.

## Questions

Consider not only requirements and spec directly but intent (why before how), development constraints and thought process. Usually considering these aspects yields higher impact questions earlier in the process.

If the development documentation or other relevant file specifies some of these aspects it is safe to assume answers given this information.

Skip a question when every likely answer leads to the same outcome or a wrong guess is cheap to reverse later, and list it as an assumption in the round so the user can still overturn it.

## Research

Facts are your job and decisions are the user's. When a question on the frontier depends on a fact from the codebase, its documentation or the web, call the Skill tool with `rflow:research` to find it rather than asking the user.

Research runs in the background so it does not block a round. Treat each pending report as an open decision, so only the questions downstream of it wait, and ask the rest of the frontier now. When a report arrives, settle the decisions it answers, recompute the frontier, and cite the source beside any recommendation that rests on it.

## Process

Work in rounds asking the frontier of available questions each time. Try not to overload the user with too many questions at once (around 6 depending on length and complexity but less is preferred) and instead ask in the next round. Prioritise open questions on the decision tree that have the most impact to later questions.

Format each round following `${CLAUDE_SKILL_DIR}/templates/round.md`, with your recommended answer under each question. A question revised after the user backtracks keeps its number with a letter, eg 3a.

Sometimes with more information the user may backtrack or change previous answers. This is expected sometimes and you should rethink the state of the decision tree, modify questions as appropriate and continue as if the user had answered that way in the first place.