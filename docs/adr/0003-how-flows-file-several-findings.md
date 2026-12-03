# Several findings reach the tracker as one Report per problem under a Batch

An audit or retro finds several problems at once. Each problem becomes its own Report, sized so that one fresh context can investigate or plan it, and the Reports one run files together in a repo sit under a Batch parent that one session takes up with a fresh context for each Report. Primary sources keep one problem per issue and use a parent only to track progress, as Mozilla ("If you have multiple issues, please file separate bug reports"), Apache OpenOffice ("one issue per problem"), Rust tracking issues ("open a dedicated issue for the specific matter") and Bugzilla meta bugs do, and as Snyk, SonarQube Server and Dependabot file by default.

## Considered Options

- Formerly one bug Report and one request Report holding every pick as numbered leads, so an audit cost at most two sessions (#88), changed because a Report outgrew one fresh context, a lead could not close or match as a known lead on its own, and no tracker guide or findings tool checked bundles unrelated problems in one issue. OpenOffice states the cost: "The more crowded an issue is, the more likely is it that some problems may get lost over time".
- One session working every Report in one shared context, rejected because independent SWE-Bench Pro issues worked in one session kept mean accuracy within 1.7 points for Opus 4.6 but lost run to run consistency in 8 of 9 settings, inspected 24 to 32% fewer files and carried unchecked assumptions forward (arXiv 2611.41417, a preprint).
- One session per Report with no parent, as each bug Report was before #88, rejected because each Report then costs its own session and nine single-finding Reports were planned together as one spec anyway.
- A map as the parent, rejected because a map holds decision tickets and answers one destination, while a Batch holds Reports and answers nothing.

## Consequences

- Two findings share a Report only when their evidence names one cause, since separate Reports for one defect become duplicates (Bettenburg et al, ICSM 2008, "Multiple failures, one defect").
- A later audit or retro matches a known lead against one Report rather than a numbered lead inside one.
- A Report with several numbered leads, and the split off and left out records it needed, no longer exist.
