# Flows track an issue's progress by its native GitHub status, and the assignee stays the claim

Flows need to tell from GitHub which issues a session may take, and the human needs to see what is free, being worked, waiting on them or done. So `scripts/rflow` sets each issue's native GitHub status, Todo when ready to take, In progress once claimed, Backlog while it waits on the human, and the closed statuses through closing, while GitHub itself moves each issue a pull request closes to In review when it opens, and flows select only issues in Todo with no assignee. The assignee stays the claim, because a status write is last-write-wins and only the assign-then-read check in `rflow claim` settles two logins claiming at once.

## Considered Options

- A Projects v2 Status field, rejected because it needs a linked project, the `project` token scope that `gh auth login` does not grant, and an `item-add` before each edit, while a custom Waiting option there would not sync back to the issue's own status.
- Labels such as `status:waiting`, rejected because GitHub's search and repository boards read the native status and not a label, so the human would see two statuses that can disagree.
- Backlog and Todo as one free state with waiting marked by a blocking HITL ticket, rejected because each wait would add an issue, while Backlog already reads on GitHub as not ready to start.
- The status as the claim, rejected because a status write is last-write-wins, so two sessions setting In progress at once both believe they hold the issue.
- A claim comment as a token per session, so that two sessions of one login tell each other apart, rejected because it adds a comment write and read to every claim and leaves a comment on every issue, to close a gap of about one second.
- A fallback for repos without statuses, rejected because the fallback would outlive the preview it covers.
- `rflow ship` setting In review on the spec or lone ticket it shipped, which left a spec's tickets in Todo until the merge, changed because GitHub already moves every issue a pull request closes to In review when it opens, the tickets included, so the write repeated GitHub's and the docs said the tickets stayed Todo when they did not.
- Formerly the assignee alone, with a waiting Report left open, unassigned and carrying a comment, changed because selection never reads comments, so the next session took the waiting Report again.

## Consequences

- Issue statuses are a GitHub public preview from 23 November 2026, so a change to them reaches every flow through `scripts/rflow` alone.
- GitHub sets Todo when a person is assigned, so `rflow claim` sets In progress after its assign-then-read check rather than relying on that.
- A spec's tickets carry no claim and rflow writes no status on them, so they show Todo while the spec is built and follow the spec's pull request from when it opens.
- Two sessions of one gh user that claim one issue at the same moment both succeed, since assigning a login the issue already holds changes nothing and the read after it shows each session only that login. The gap runs from the assignee read to the assign, about one second, so the user meets it only by starting two sessions on one Batch or map at once.
- `rflow ticket` takes a reused issue with no comment, in Backlog or with no status, as one whose Todo write failed and sets Todo, so it also moves one the human put in Backlog without a comment, and it leaves in Backlog one whose Todo write failed once anyone has commented on it.
- An issue filed by hand starts in Backlog, so it reaches a flow only when the human names it or moves it to Todo.
