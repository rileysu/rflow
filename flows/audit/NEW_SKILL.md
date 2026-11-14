---
name: audit
description: Sweep a scope of the repo for bugs, deepening opportunities and doc drift in a docs worktree, then log the picked findings as tickets and finish.
argument-hint: "[path, area or git ref]"
disable-model-invocation: true
---

# Audit

An audit sweeps a scope of the repo for **findings** in three categories, **bug**, **deepening opportunity** and **doc drift**, and logs the findings the user picks to the issue tracker as tickets. Every finding reaches the tracker as it was found, and its fix belongs to the ticket's implementation.