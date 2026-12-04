## Questions

<each question to ask, by its name and definition, including the evidence its findings must show>

## Scope

<the scope as the caller gave it, either the git refs that bound its changes or its list of files, the worktree to read it from, and the commands that show it>

## Signal bar

<which findings the caller wants reported, as the caller named them, or "Every finding" when the caller named none>

## Guidelines

<a detailed description on how to evaluate each question, covering the aspects to evaluate, smells, tools to quantify guidelines, and the files each question rests on>

## Report

<the template for the final report, starting from this one>

```md
## <question>

<one sentence on whether the scope passes the question>

1. <finding>
   - Severity: Blocker | High | Low
   - Evidence: <file>:<line>, <the evidence the question asks for>
   - Sources: <the guideline, spec line or file the finding rests on>
   - Questions: <every question that raised the finding, only when more than one did, and otherwise leave this line out>
   - Fix: <the one change that resolves it, only when the reviewer's definition gives the finding a `Fix`, and otherwise leave this line out>

<one such section per question asked, in the order asked>
```

## Misc

<anything the reviewer needs that the template doesn't accommodate, such as earlier findings the scope should resolve>
