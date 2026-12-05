# A test checks a Guarantee, and a fixed bug strengthens the test of the Guarantee it broke

Tests took 32% of the lines changed over 40 commits, `tests/rflow.bats` holds 1560 lines for 654 lines of script, and agent review caught 40 of 74 past bugs while no test layer caught more than 1 (#108, #109). So every layer follows one principle, after Software Engineering at Google's "any guarantee that a system makes ... in a particular state" (#114, #118). A test checks a Guarantee, and earns its place only when it fails on a break a user or calling skill would see and no narrower test already fails on that break. A fixed bug, whether review or a user found it, strengthens the test of the Guarantee it broke at the cheapest layer that would have caught it, or adds that Guarantee's first test, and that test fails on the code or prose from before the fix. A bug adds no test when the fix moves the Guarantee to a cheaper layer that tests it there, makes the bug impossible, or is a slip no likely edit repeats, so bug tests never pile up apart from the Guarantees they protect.

The layers differ only in what a test is and when a Guarantee gets its first test.

| Layer | A test is | A Guarantee gets its first test |
| --- | --- | --- |
| bats | One test per Guarantee of `scripts/rflow` | For every Guarantee |
| Node static checks on prose | One invariant every file holds, eg every cited path resolves | For every Guarantee |
| `tests/opencode.test.js`, `tests/evals.test.js` | One invariant per Guarantee the plugin or fixture makes | For every Guarantee |
| shellcheck, `claude plugin validate --strict` | The tool's config | Never, since the tool checks every change as it is |
| Paid eval suite | One grader in a case, where a case is one scenario of a starting state and a prompt | Only once a bug a user hit breaks it |

## Considered Options

- A test per bug named after its issue, as bats-core, dokku and asdf keep, rejected because those tests only accumulate, while a test per Guarantee grows the suite by at most one test however many bugs a Guarantee has had.
- At most one paid case per flow, rejected because a case is one scenario in the `claude plugin eval` docs and Anthropic's eval guidance, and a Guarantee can need two, such as `plan` stopping on an open map and planning from a closed one (#93). A flow's cases share its directory, and a bug adds a grader to the case whose scenario shows it, or a case only when none starts from that state.
- A test for every paid Guarantee, rejected because each case costs $0.66 to $1.10 a run against a $3 cap (#113), and Hamel Husain's eval guidance writes evaluators "for errors you discover, not errors you imagine".
- A refusal test that asserts its full message, as rbenv, pyenv and asdf do in 64% to 91% of refusal tests, rejected because the message names the next step and changes when that advice is reworded.
- A refusal test that asserts only its exit status, as git-secret does, rejected because every refusal in `scripts/rflow` exits 1, so the test also passes when another refusal fires or its setup broke. It asserts the exit status and that the protected state is unchanged.
- A test for every malformed argument, rejected because it guards a mistake nobody has made, unless the bad input could reach an action that destroys work, which a refusal test then covers.
- Formerly every behaviour of `scripts/rflow` had a test, changed to its Guarantees because a test of each internal path costs upkeep that no caller's break repays.
- Formerly each fixed bug got the test that would have caught it, changed because a bug that the fix makes impossible, or a slip that no likely edit repeats, gives a test that cannot fail again.
- Formerly a prose bug a user hit had to add a paid case, changed because it grew the paid suite by one case per bug, the pile-up the principle avoids for every other layer. A prose rule nobody had stated and that stating fixes is a slip unless it returns, as Hamel Husain keeps paid evals for "failures that persist after fixing your prompts" (#118).

## Consequences

- The 126 existing bats tests are pruned against the principle.
- A paid grader's failure on the prose before its fix is shown once at the default 3 runs, since one run is noisy.
- No tool enforces the principle, since only a reader can judge whether a mistake will recur, so `rflow:review-code` applies it as a standard of `docs/development.md`.
