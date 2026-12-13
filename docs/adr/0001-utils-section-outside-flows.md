# Why a skill section outside the flow model

rflow holds every skill in two sections, `flows/` and `practices/`, and both exist to change a repo: a flow opens a worktree and ships a pull request, and a practice is a step a flow calls. Some work an agent does for the user changes no repo and ships nothing, such as culling the harness's own memory. Forcing that into a flow would give it a worktree and a pull request it does not need, and forcing it into a practice would make it model-invoked when the user drives it. So `utils/` is a third section for user-invoked skills that run outside the flow model, and the harnesses register it beside the other two.

## Considered Options

- A flow that runs in the current checkout, like `audit` and `retro`, changed because those still publish Reports and end in tracked work, while a util ships nothing.
- A practice, changed because a practice is model-invoked and a step of a flow, while a util is user-invoked and stands alone.

## Consequences

- Both harnesses' registration and the tests that enumerate sections learn a third section, `utils/`.