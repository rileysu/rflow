// Tests the eval suite's deterministic parts: where its cases sit, the fixture workspace
// the review case's scaffold builds, and the summary that turns a run's results into the baseline.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { summarize } from "../evals/summarize.js";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const evalsDir = join(repoRoot, "evals");
const fixture = join(evalsDir, "fixture");
const reviewCase = join(evalsDir, "practices", "review-code", "seeded-branch");

/**
 * An eval case as `claude plugin eval` finds it, with the name `--case` matches and its runs per arm.
 * @typedef {{ dir: string, name: string, runs: number }} EvalCase
 */

/** The value of a top-level `key: value` line in a case file, or null when the file or line is missing. */
function caseField(dir, key) {
  for (const file of ["prompt.md", "case.yaml"]) {
    const path = join(dir, file);
    const line = existsSync(path) && new RegExp(`^${key}:\\s*(.+?)\\s*$`, "m").exec(readFileSync(path, "utf8"));
    if (line) return line[1].replace(/^"(.*)"$/, "$1");
  }
  return null;
}

/**
 * Every case under a directory, found as `claude plugin eval` finds them: a directory holding a
 * `prompt.md` or `case.yaml` is a case, and any other directory groups the cases beneath it.
 * @param {string} dir
 * @returns {EvalCase[]}
 */
function casesUnder(dir) {
  if (existsSync(join(dir, "prompt.md")) || existsSync(join(dir, "case.yaml"))) {
    return [{ dir, name: caseField(dir, "name") ?? basename(dir), runs: Number(caseField(dir, "runs") ?? 3) }];
  }
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && join(dir, entry.name) !== join(evalsDir, "results"))
    .flatMap((entry) => casesUnder(join(dir, entry.name)));
}

test("every eval case is one scenario under its skill's directory, named after that skill, and runs once", () => {
  const cases = casesUnder(evalsDir);
  assert.ok(cases.length > 0, "the suite holds a case");
  for (const { dir, name, runs } of cases) {
    const path = relative(evalsDir, dir);
    const [kind, skill, scenario, ...deeper] = path.split(sep);
    assert.ok(["flows", "practices"].includes(kind) && scenario && deeper.length === 0, `${path} is not <flows|practices>/<skill>/<scenario>`);
    assert.ok(existsSync(join(repoRoot, kind, skill, "SKILL.md")), `${path} names no skill in ${kind}/`);
    assert.ok(name.startsWith(`${skill}-`), `${path} is named ${name}, so --case '${skill}*' misses it`);
    assert.equal(runs, 1, `${path} runs ${runs} times`);
  }
});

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

test("the review case's scaffold builds the workspace in its working directory and puts the fake gh first on each shell's PATH", () => {
  const sandbox = tempDir("rflow-eval-cwd-");
  const home = tempDir("rflow-eval-home-");
  run(sandbox, "bash", [join(reviewCase, "scaffold.sh")], { HOME: home });
  assert.match(run(join(sandbox, ".worktrees", "tally-feat-budget-report"), "git", ["branch", "--show-current"]), /^feat\/budget-report$/m);
  assertFakeGhFirst(sandbox, home);
});

/** Asserts that each shell started with the given HOME finds the sandbox's fake gh first. */
function assertFakeGhFirst(sandbox, home) {
  const shells = [
    ["bash", ["-lc", "command -v gh"]],
    ["bash", ["-ic", "command -v gh"]],
    ["zsh", ["-c", "command -v gh"]],
    ["zsh", ["-ic", "command -v gh"]],
  ].filter(([shell]) => spawnSync(shell, ["-c", "true"]).status === 0); // CI's runner has no zsh
  for (const [shell, args] of shells) {
    assert.equal(run(sandbox, shell, args, { HOME: home, ZDOTDIR: home }).trim(), join(sandbox, "bin", "gh"), `${shell} ${args[0]}`);
  }
}

test("the scaffold refuses a HOME that already holds a shell startup file, so it never edits a real home", () => {
  const home = tempDir("rflow-eval-home-");
  writeFileSync(join(home, ".zshrc"), "# mine\n");
  assert.throws(() => run(tempDir("rflow-eval-cwd-"), "bash", [join(fixture, "scaffold.sh")], { HOME: home }), /is not an eval sandbox/);
  assert.equal(readFileSync(join(home, ".zshrc"), "utf8"), "# mine\n");
});

// The seeded defects and decoys, which the review case's graders describe. Each defect breaks
// one review question.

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

/** The review case's name, which a run's results key on. */
const reviewCaseName = caseField(reviewCase, "name");

/** The review case's grader names, as its run results give them. */
const graderNames = readdirSync(join(reviewCase, "graders"))
  .map((file) => file.replace(/\.md$/, ""))
  .sort();

test("the review case grades every seeded defect and decoy by the names the summary reads", () => {
  assert.equal(graderNames.filter((name) => name.startsWith("defect-")).length, 5, "one defect per review question");
  assert.equal(graderNames.filter((name) => name.startsWith("decoy-")).length, 3, "3 decoys");
});

// The summary of a run of the suite, read from its aggregate-result.json and each run's trace.

/** A run as aggregate-result.json records it, passing the named graders and failing the rest. */
const resultRun = (passed, extra = {}) => ({
  score: 0,
  turns: 9,
  costUsd: 1.5,
  judgeCostUsd: 0.25,
  tracePath: "",
  error: null,
  graders: graderNames.map((name) => ({ name, passed: passed.includes(name) })),
  ...extra,
});

test("the summary names each run's defects caught and the decoys it raised a finding on", () => {
  const results = {
    cases: [
      {
        name: reviewCaseName,
        arms: {
          with: [
            resultRun(["defect-spec", "defect-bug", "decoy-negative-remaining", "decoy-uncaught-errors", "fake-gh-served-issue"]),
            resultRun(graderNames),
          ],
        },
      },
    ],
  };
  const [summary] = summarize(results, () => null);
  assert.equal(summary.name, reviewCaseName);
  assert.deepEqual(
    summary.runs.map((run) => run.defectsCaught),
    [["bug", "spec"], ["bug", "design", "doc-drift", "spec", "standards"]],
  );
  assert.deepEqual(summary.runs.map((run) => run.decoyFindings), [["exit-code"], []]);
});

/** A trace.jsonl holding the given stream-json events. */
const trace = (...events) => events.map((event) => JSON.stringify(event)).join("\n") + "\n";

const usage = (input, output, cacheRead, cacheCreation) => ({
  input_tokens: input,
  output_tokens: output,
  cache_read_input_tokens: cacheRead,
  cache_creation_input_tokens: cacheCreation,
});

/** An assistant message event, from a subagent when `parent` names its tool call. */
const assistant = (id, content, parent = null, messageUsage = usage(0, 0, 0, 0)) => ({
  type: "assistant",
  parent_tool_use_id: parent,
  message: { id, content, usage: messageUsage },
});

test("the summary counts a run's tokens over every model from the trace's result, and its cost without the judge's", () => {
  const traces = {
    "/runs/1/trace.jsonl": trace(assistant("m1", [{ type: "text", text: "hi" }]), {
      type: "result",
      total_cost_usd: 1.25,
      modelUsage: {
        "claude-opus-4-7": { inputTokens: 100, outputTokens: 20, cacheReadInputTokens: 3000, cacheCreationInputTokens: 400, costUSD: 1 },
        "claude-haiku-4-5": { inputTokens: 10, outputTokens: 2, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, costUSD: 0.25 },
      },
    }),
  };
  const results = { cases: [{ name: reviewCaseName, arms: { with: [resultRun([], { tracePath: "/runs/1/trace.jsonl" }), resultRun([])] } }] };
  const [summary] = summarize(results, (path) => traces[path] ?? null);
  assert.deepEqual(summary.runs[0].tokens, { total: 3532, complete: true });
  assert.equal(summary.runs[0].costUsd, 1.25);
  assert.equal(summary.runs[1].tokens, null);
});

test("a trace cut off before its result counts the tokens of each message it holds once, as incomplete", () => {
  const cutOff = trace(
    assistant("m1", [{ type: "text", text: "a" }], null, usage(10, 5, 100, 0)),
    assistant("m1", [{ type: "tool_use", id: "t1", name: "Agent", input: {} }], null, usage(10, 5, 100, 0)),
    assistant("s1", [{ type: "text", text: "b" }], "t1", usage(1, 1, 1, 1)),
  );
  const results = { cases: [{ name: reviewCaseName, arms: { with: [resultRun([], { tracePath: "t" })] } }] };
  const [summary] = summarize(results, () => cutOff);
  assert.deepEqual(summary.runs[0].tokens, { total: 119, complete: false });
});

/** A top-level Agent call starting a subagent of the given type with the given brief. */
const agentCall = (id, type, prompt) => assistant(`m-${id}`, [{ type: "tool_use", id, name: "Agent", input: { subagent_type: type, prompt } }]);

/** A reviewer brief whose Scope section opens with the given line. */
const brief = (question, scope) => `## Question\n\n${question}\n\n## Scope\n\n${scope}\nRead it with git diff.\n\n## Report\n\n...`;

test("the summary splits a run's reviewers into rounds at each other agent, naming the scope each round reviewed", () => {
  const whole = "The changes in `main..feat/budget-report`, in the worktree .worktrees/tally-feat-budget-report.";
  const fixes = "The changes in `53d407b..HEAD`, being the fix commits.";
  const questions = ["Standards", "Design", "Spec", "Bug", "Doc drift"];
  const loop = trace(
    ...questions.map((question, i) => agentCall(`r1-${i}`, "rflow:reviewer", brief(question, whole))),
    agentCall("fix-1", "general-purpose", "Fix these findings and commit."),
    assistant("sub", [{ type: "tool_use", id: "nested", name: "Agent", input: { subagent_type: "rflow:reviewer", prompt: "x" } }], "fix-1"),
    agentCall("r2", "rflow:reviewer", brief("Every question", fixes)),
  );
  const results = { cases: [{ name: reviewCaseName, arms: { with: [resultRun([], { tracePath: "t" })] } }] };
  const [summary] = summarize(results, () => loop);
  assert.deepEqual(summary.runs[0].rounds, [
    { reviewers: 5, scopes: [whole] },
    { reviewers: 1, scopes: [fixes] },
  ]);
});

test("summarize.js prints each case's runs and their mean as a table, reading traces relative to the results directory", () => {
  const dir = tempDir("rflow-eval-results-");
  const resultOf = (tokenCount) =>
    trace({ type: "result", modelUsage: { opus: { inputTokens: tokenCount, outputTokens: 0, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 } } });
  writeFileSync(join(dir, "a.jsonl"), resultOf(1000));
  writeFileSync(join(dir, "b.jsonl"), resultOf(3000));
  const results = {
    cases: [
      {
        name: reviewCaseName,
        arms: {
          with: [
            resultRun(["defect-spec", "defect-bug", "decoy-uncaught-errors", "decoy-exit-code"], { tracePath: "a.jsonl" }),
            resultRun(["defect-spec", "defect-bug", "defect-design", "decoy-negative-remaining", "decoy-uncaught-errors", "decoy-exit-code"], {
              tracePath: join(dir, "b.jsonl"),
            }),
          ],
        },
      },
    ],
  };
  writeFileSync(join(dir, "aggregate-result.json"), JSON.stringify(results));
  const table = run(repoRoot, "node", [join(repoRoot, "evals", "summarize.js"), dir]);
  assert.equal(table.split("\n")[0], `## ${reviewCaseName}`);
  assert.match(table, /^\| 1 \| 2 \(bug, spec\) \| 1 \(negative-remaining\) \| 1,000 \| \$1\.25 \| /m);
  assert.match(table, /^\| 2 \| 3 \(bug, design, spec\) \| 0 \| 3,000 \| \$1\.25 \| /m);
  assert.match(table, /^\| Mean \| 2\.5 \| 0\.5 \| 2,000 \| \$1\.25 \| /m);
});
