# Reviewer dispatch

A review asks several questions of one scope, and a scope can pass one while failing another, so each question goes to its own reviewer. This file holds the one-reviewer-per-question rule and the brief each reviewer fills, so `review-code` and `audit` share one dispatch rather than each reaching the other's private templates.

Start one reviewer per question, all in the same turn, and wait for every report before continuing. Give each reviewer the model the sibling `models.md` names for its tier. Each reviewer reads the entire scope itself and answers only its assigned question.

The reviewer's definition holds its tools and report format, so its brief names the question as the calling skill defines it, the scope's bounds as git refs, the worktree to read from, and the files the question rests on. Fill the brief from this template:

````md
## Question

<the question's name and definition>

## Scope

<the details of where the scope is located and what commands are needed to see it>

## Guidelines

<a detailed description on how to evaluate for the provided question: aspects to evaluate, smells, tools to quantify guidelines>

## Report

<the template for the final report, starting from this one>

```md
<one sentence on whether the scope passes the question>

### Findings

1. <finding>
   - Severity: Blocker | High | Low
   - Evidence: <file>:<line>, <quoted code>
   - Sources: <the guideline, spec line or file the finding rests on>
```

## Misc

<anything the reviewer needs that the template doesn't accomodate>
````