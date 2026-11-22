# Development

## Setup

- <what a fresh clone or worktree needs before the commands below work and that the repo does not pin itself, eg a tool version, an env var, a service, or a gitignored file to copy>

## Commands

| Purpose | Command |
| --- | --- |
| <eg install, build, run, run one test file, run the full suite, run with debug logs, run every pre-push check> | `<command>` |

## Architecture

- <one boundary or invariant per line that reading the code would not show, eg which module owns a concept or what must never import what>

## Standards

- <one rule per line that no tool checks, with its reason when the reason isn't obvious, eg an old pattern that new code must not copy>

## Enforced by tooling

| Tool | Config | Runs in |
| --- | --- | --- |
| <tool> | `<config file>` | <CI, a pre-commit hook, or both> |

## Verifying a change

- <where tests live and which existing test to copy for a new one>
- <which Commands rows a change must pass before it is pushed, and what CI runs that a local run skips>
