---
name: document-development
description: Document how to develop the project in docs/development.md, the development guide. Use when a change touches how the repo is built, run, tested or checked, such as its commands, CI workflows, linter configs or standards, or when writing or editing docs/development.md.
---

# Document Development

The guide tells an agent or person how to develop the whole repo, from the commands that build and run it to how a change is tested and verified before it is pushed, so that they can work in the repo without asking.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/docs.md` if you haven't already.

## Goal

The guide is sound when someone can build, change and verify the repo from it alone, and every command and rule in it matches the repo. When the guide is first created, fill each section the repo already answers, such as Commands from its package scripts and Enforced by tooling from its CI workflows and linter configs.

## Guide

A tool that enforces rules goes under Enforced by tooling with its config file, so reviewers skip what it reports, and every other rule a review can cite by line goes under Standards. Leave a section out until it holds a fact, and keep the guide under 200 lines, since the agent file imports it into every session.

Follow `${CLAUDE_SKILL_DIR}/templates/development.md`.
