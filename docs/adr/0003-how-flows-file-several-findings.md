# An audit or retro files its picks as one Batch per report label, and a flow takes one finding per session

An audit or retro picks several findings at once, and the tracker should hold only what the user will act on soon, while each piece of work stays small enough for one fresh context. So a run files the findings it picks under one report label in one repo as checklist lines of one Batch issue, and investigate or plan takes one finding per session and ticks its line with a link to the work it became or the reason it needs none. Findings tools keep one list with a status per finding until someone acts, as Renovate's Dependency Dashboard creates nothing until an item is approved, a GitHub code scanning issue tracks up to 50 alerts, and a Trail of Bits report records a fix status per finding.

## Considered Options

- Formerly at most two Reports, each holding every pick as numbered leads that one session worked in turn (#88), changed because that session worked several problems in one context. Independent SWE-Bench Pro issues worked in one session kept mean accuracy within 1.7 points for Opus 4.6 but lost run to run consistency in 8 of 9 settings, inspected 24 to 32% fewer files and carried unchecked assumptions forward (arXiv 2611.41417, a preprint), and Anthropic's long-running harness found working "on only one feature at a time" was "critical".
- One child Report per finding under a parent issue, as Rust tracking issues, Bugzilla meta bugs and GitHub sub-issues group work and as Mozilla asks ("If you have multiple issues, please file separate bug reports"), rejected because an audit of nine picks still files ten issues at once, the overload the grouping exists to stop.
- The Batch as the parent of the tickets and specs its lines became, so GitHub shows sub-issue progress, rejected because that progress counts only the lines that became work, GitHub closes no parent by itself while a Batch closes once its last line is ticked, and a ticket with a Batch parent falls outside the spec, map or no parent rule that implement and the ticket templates read. The link in each ticked line already gives the work a backlink to its Batch.
- One Report per finding with no parent, as before #82, rejected for the same reason, and because nine single-finding Reports were planned together as one spec anyway.
- Investigate taking a whole bug Batch with a fresh subagent per finding, rejected so that bugs and feats follow one rule, since plan must not carry one feat's context into another and a Batch already keeps the issue count low.
- A map as the container, rejected because a map holds decision tickets and answers one destination, while a Batch lists findings and answers nothing.

## Consequences

- A finding becomes its own issue only once a flow works it, so one problem per issue holds for work but not for findings that wait.
- Two findings share a line only when their evidence names one cause, since separate entries for one defect become duplicates (Bettenburg et al, ICSM 2008, "Multiple failures, one defect").
- A later audit or retro checks unticked lines of open Batches as well as issues when it marks known findings.
- A line of any Batch, open or closed, ticked with the reason it needs no work also counts as a known finding, since that tick decides the finding the same way closing a Report as not planned does.
- A run that picks only one finding under a label in a repo files it as a Report, since a Batch of one adds an issue with nothing to group, and a Report already holds one finding.
- Two sessions that tick lines of one Batch at once can lose a tick, since each writes back the whole body it read, and a later `rflow` command that ticks a line would close that gap.
- The numbered leads of a Report, and the split off and left out records they needed, no longer exist.
