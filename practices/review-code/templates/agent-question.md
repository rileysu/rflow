## Question

<the question's name and definition>

## Scope

<the scope as the caller gave it, either the git refs that bound its changes or its list of files, the worktree to read it from, and the commands that show it>

## Guidelines

<a detailed description on how to evaluate for the provided question, covering the aspects to evaluate, smells, tools to quantify guidelines, and the files the question rests on>

## Report

<the template for the final report, starting from this one>

```md
<one sentence on whether the scope passes the question>

### Findings

1. <finding>
   - Severity: Blocker | High | Low
   - Evidence: <file>:<line>, <the quote or command output the question asks for>
   - Sources: <the guideline, spec line or file the finding rests on>
   - Fix: <the one change that resolves it, only when the reviewer's definition gives the finding a `Fix`, and otherwise leave this line out>
```

## Misc

<anything the reviewer needs that the template doesn't accomodate>
