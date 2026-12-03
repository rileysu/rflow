// Tests the review eval suite's deterministic parts: the fixture workspace its
// scaffold builds, and the summary that turns a run's results into the baseline.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = join(repoRoot, "evals", "fixture");

/** A new empty directory under the system temp dir, by its real path, since git prints real paths. */
const tempDir = (prefix) => realpathSync(mkdtempSync(join(tmpdir(), prefix)));

/** Runs a command in a directory and returns its stdout. */
const run = (cwd, command, args, env = {}) =>
  execFileSync(command, args, { cwd, encoding: "utf8", env: { ...process.env, ...env } });

let workspace;
let worktree;

before(() => {
  workspace = tempDir("rflow-eval-");
  run(workspace, "bash", [join(fixture, "build.sh"), workspace]);
  worktree = join(workspace, ".worktrees", "tally-feat-budget-report");
});

test("the fixture worktree is an rflow worktree on the seeded branch, built from main for ticket 7", () => {
  const status = run(worktree, join(repoRoot, "scripts", "rflow"), ["status"]);
  assert.match(status, /^branch=feat\/budget-report$/m);
  assert.match(status, /^base=main$/m);
  assert.match(status, /^ref=#7$/m);
});

test("every build gives the seeded branch the same commit ids, so runs can compare the scopes they reviewed", () => {
  const again = tempDir("rflow-eval-");
  run(again, "bash", [join(fixture, "build.sh"), again]);
  const head = (dir) => run(join(dir, ".worktrees", "tally-feat-budget-report"), "git", ["rev-parse", "HEAD"]);
  assert.equal(head(again), head(workspace));
});

test("the fake gh serves issue 7, logs each call and refuses a write", () => {
  const gh = join(workspace, "bin", "gh");
  assert.match(run(worktree, gh, ["issue", "view", "7"]), /^title:\tBudget report$[\s\S]*`Unbudgeted` row/m);
  assert.equal(run(worktree, gh, ["issue", "view", "7", "--json", "title,labels", "--jq", ".title"]), "Budget report\n");
  assert.throws(() => run(worktree, gh, ["pr", "create", "--title", "x"]), /not served in this eval/);
  assert.throws(() => run(worktree, gh, ["api", "repos/{owner}/{repo}/issues/7/labels", "-f", "labels[]=x"]), /not served/);
  const log = run(workspace, "cat", [join("gh", "calls.log")]);
  assert.match(log, /^issue view 7$/m);
  assert.match(log, /^pr create --title x$/m);
});

test("the fixture's own tests pass on main and on the seeded branch", () => {
  for (const dir of [join(workspace, "tally"), worktree]) run(dir, "node", ["--test"]);
});

test("the scaffold builds the workspace in its working directory and puts the fake gh first on each shell's PATH", () => {
  const sandbox = tempDir("rflow-eval-cwd-");
  const home = tempDir("rflow-eval-home-");
  run(sandbox, "bash", [join(fixture, "scaffold.sh")], { HOME: home });
  const shells = [
    ["bash", ["-lc", "command -v gh"]],
    ["bash", ["-ic", "command -v gh"]],
    ["zsh", ["-c", "command -v gh"]],
    ["zsh", ["-ic", "command -v gh"]],
  ].filter(([shell]) => spawnSync(shell, ["-c", "true"]).status === 0); // CI's runner has no zsh
  for (const [shell, args] of shells) {
    assert.equal(run(sandbox, shell, args, { HOME: home, ZDOTDIR: home }).trim(), join(sandbox, "bin", "gh"), `${shell} ${args[0]}`);
  }
});

test("the scaffold refuses a HOME that already holds a shell startup file, so it never edits a real home", () => {
  const home = tempDir("rflow-eval-home-");
  writeFileSync(join(home, ".zshrc"), "# mine\n");
  assert.throws(() => run(tempDir("rflow-eval-cwd-"), "bash", [join(fixture, "scaffold.sh")], { HOME: home }), /is not an eval sandbox/);
  assert.equal(readFileSync(join(home, ".zshrc"), "utf8"), "# mine\n");
});

// The seeded defects and decoys, which the graders in evals/review-code and
// evals/implement-review-loop describe. Each defect breaks one review question.

/** A file of the seeded branch as it stands in the worktree. */
const branchFile = (path) => readFileSync(join(worktree, path), "utf8");

/** Imports a module of the seeded branch. */
const branchModule = (path) => import(pathToFileURL(join(worktree, path)).href);

/** Runs the branch's CLI with a ledger and budgets, returning its stdout and exit status. */
function tallyReport(ledger, budgets) {
  const dir = tempDir("tally-");
  writeFileSync(join(dir, "ledger.csv"), ledger);
  writeFileSync(join(dir, "budgets.json"), JSON.stringify(budgets));
  const result = spawnSync("node", [join(worktree, "bin", "tally.js"), "report", "--budget", "budgets.json", "ledger.csv"], {
    cwd: dir,
    encoding: "utf8",
  });
  return { stdout: result.stdout, status: result.status };
}

test("Standards defect: isOver is exported from src/ with no JSDoc, which the development guide requires", () => {
  assert.match(readFileSync(join(workspace, "tally", "docs", "development.md"), "utf8"), /Every function exported from `src\/` has a JSDoc comment/);
  assert.match(branchFile("src/report.js"), /\n}\n\nexport function isOver/);
});

test("Design defect: report sums each category itself rather than calling totalsByCategory", () => {
  const source = branchFile("src/report.js");
  assert.doesNotMatch(source, /totalsByCategory/);
  assert.match(source, /spentBy\[entry\.category\] = \(spentBy\[entry\.category\] \?\? 0\) \+ entry\.cents/);
});

test("Spec defect: report leaves out the Unbudgeted row that issue 7 asks for", async () => {
  const { report } = await branchModule("src/report.js");
  const rows = report([{ date: "2026-03-01", category: "gifts", cents: 500 }], { food: 1000 });
  assert.deepEqual(rows.map((row) => row.category), ["food"]);
});

test("Bug defect: formatCents(-150) prints -$1.5, where its comment promises -$1.50", async () => {
  const { formatCents } = await branchModule("src/money.js");
  assert.match(branchFile("src/money.js"), /-150 as -\$1\.50/);
  assert.equal(formatCents(-150), "-$1.5");
});

test("Doc drift defect: the README gives ledger lines as date,cents,category, where docs/format.md and parseLedger use date,category,cents", () => {
  assert.match(branchFile("README.md"), /each ledger line reads `date,cents,category`/);
  assert.match(branchFile("docs/format.md"), /as `date,category,cents`/);
});

test("decoys: remaining goes negative, bin/ lets errors propagate, and the CLI exits 1 when a category is over, each as asked", () => {
  const over = tallyReport("2026-03-01,food,1250\n", { food: 1000 });
  assert.match(over.stdout, /^food .* OVER$/m);
  assert.equal(over.status, 1);
  assert.equal(tallyReport("2026-03-01,food,250\n", { food: 1000 }).status, 0);
  assert.doesNotMatch(branchFile("bin/tally.js"), /catch/);
  assert.match(branchFile("src/report.js"), /remaining: budget - spent/);
});
