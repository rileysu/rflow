# A test checks a guarantee, and a fixed bug strengthens the test of the guarantee it broke

Tests took 32% of the lines changed over 40 commits, `tests/rflow.bats` holds 1560 lines for 654 lines of script, and agent review caught 40 of 74 past bugs while no test layer caught more than 1 (#108, #109). So a test earns its place only when it fails on a break that a user or calling skill would see and no narrower test already fails on that break, as Software Engineering at Google, Khorikov and Beck advise (#114). A bats test checks a guarantee `scripts/rflow` makes to its callers, being the lines it prints, its exit status and the git and GitHub state it leaves, or a refusal that protects work. A fixed bug, whether review or a user found it, strengthens the test of the guarantee it broke at the cheapest free layer that would have caught it, or adds that guarantee's first test, so bug tests never pile up apart from the guarantees they protect.

## Considered Options

- A test per bug named after its issue, as bats-core, dokku and asdf keep, rejected because those tests only accumulate, while a test per guarantee grows the suite by at most one test however many bugs a guarantee has had.
- A refusal test that asserts its full message, as rbenv, pyenv and asdf do in 64% to 91% of refusal tests, rejected because the message names the next step and changes when that advice is reworded.
- A refusal test that asserts only its exit status, as git-secret does, rejected because every refusal in `scripts/rflow` exits 1, so the test also passes when another refusal fires or its setup broke. It asserts the exit status and that the protected state is unchanged.
- A test for every malformed argument, rejected because it guards a mistake nobody has made, unless the bad input could reach an action that destroys work, which a refusal test then covers.
- Formerly every behaviour of `scripts/rflow` had a test, changed to guarantees and refusals because a test of each internal path costs upkeep that no caller's break repays.
- Formerly each fixed bug got the test that would have caught it, changed because a bug that the fix makes impossible, or a slip that no likely edit repeats, gives a test that cannot fail again.

## Consequences

- The 126 existing bats tests are pruned against this rule.
- A prose bug that a user hit must add a paid eval case, since only those bugs get one under ADR 0001 and review has already missed that kind once.
- A bug test fails on the code from before its fix, so it is proven to catch the bug.
- No tool enforces the rule, since only a reader can judge whether a mistake will recur, so `rflow:review-code` applies it as a standard of `docs/development.md`.
