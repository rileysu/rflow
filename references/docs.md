# Docs

Each fact lives in exactly one doc or issue, so that no two can drift apart.

| Doc | Holds | Leaves out |
| --- | --- | --- |
| `docs/glossary.md` | What each term specific to this project is | Rules on what things may or must do, how the code works, and general programming concepts |
| `docs/development.md` | How to develop the project | What words mean and why decisions were made |
| `docs/adr/` | Why one hard decision went the way it did, one decision per file | Decisions that are easy to reverse, obvious, or had no real alternative |
| `CLAUDE.md` or `AGENTS.md` | Instructions only an agent acts on, such as which skill or tool to use, and a pointer to each doc above | Facts a person working without an agent would also need |
| The issue for one piece of work | The facts about that work, such as what it builds and how, and stops holding them when the work ships | Facts that outlast the work, which the docs above hold |
