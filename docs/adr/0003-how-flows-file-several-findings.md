# An audit or retro files each pick as its own Report, grouping several under a Batch parent, and a flow takes one Report per session

An audit or retro picks several findings at once, and each finding should be small enough for one fresh context to work while the run's findings stay together as one unit. So a run files each finding it picks as its own Report, which can be claimed, matched and closed on its own, and groups several Reports as sub-issues of a Batch issue. Investigate or plan takes one Report per session and closes it with a link to the work it became or as not planned.

## Considered Options

- Formerly at most two Reports, each holding every pick as numbered leads that one session worked in turn (#88), changed because that session worked several problems in one context. Independent SWE-Bench Pro issues worked in one session kept mean accuracy within 1.7 points for Opus 4.6 but lost run to run consistency in 8 of 9 settings, inspected 24 to 32% fewer files and carried unchecked assumptions forward (arXiv 2611.41417, a preprint), and Anthropic's long-running harness found working "on only one feature at a time" was "critical".
- Formerly checklist lines of a Batch (#101), chosen because the tracker should hold only what the user will act on soon, as findings tools keep one list with a status per finding until someone acts, as Renovate's Dependency Dashboard creates nothing until an item is approved, a GitHub code scanning issue tracks up to 50 alerts, and a Trail of Bits report records a fix status per finding. It changed because a line cannot be claimed, so two sessions could work one finding; ticks rewrite the whole Batch body and can be lost; a finding number counts lines by hand; and known findings needed a separate rule for unticked and ticked lines.
- One Report per finding under a parent issue that is not a Batch, as Rust tracking issues, Bugzilla meta bugs and GitHub sub-issues group work, rejected because a flow finds a Batch by its `type:batch` label, so a parent of any other kind would need a rule of its own.
- One Report per finding with no parent, as before #82, rejected because nine Reports with no parent give the tracker nothing to group them by, and nine single-finding Reports were planned together as one spec anyway.
- The Batch as the parent of the tickets and specs its Reports became, rejected because a ticket with a Batch parent falls outside the spec, map or no parent rule that implement and the ticket templates read, and each Report's resolution comment already links the work it became.
- Investigate taking a whole bug Batch with a fresh subagent per finding, rejected so that bugs and requests follow one rule, since plan must not carry one request's context into another.
- A map as the container, rejected because a map holds decision tickets and answers one destination, while a Batch holds findings and answers nothing.

## Consequences

- A nine-pick run under one report label in one repo opens ten issues, the nine Reports and their Batch, so the Batch exists to group them rather than to reduce the count.
- GitHub's sub-issue progress on a Batch counts its Reports open or closed, so it shows how many of the run's findings are resolved.
- Separate Reports for one defect become duplicates (Bettenburg et al, ICSM 2008, "Multiple failures, one defect"), which is why findings of one cause share a Report.
- A Batch of one adds an issue with nothing to group, which is why a lone Report has no parent.
