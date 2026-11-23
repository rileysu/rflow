#!/usr/bin/env bats
# shellcheck disable=SC2030,SC2031,SC2164 # bats runs each test in a subshell under set -e
# Tests for scripts/rflow in throwaway repos, each with a bare remote and a fake gh.

setup() {
  BATS_TEST_TMPDIR=$(cd "$BATS_TEST_TMPDIR" && pwd -P) # git prints real paths, and macOS links /var to /private/var
  export GIT_CONFIG_GLOBAL=$BATS_TEST_TMPDIR/gitconfig GIT_CONFIG_NOSYSTEM=1
  git config --global user.name rflow-test
  git config --global user.email test@example.com
  git config --global init.defaultBranch main
  WS=$BATS_TEST_TMPDIR/ws # parent of the main checkout; worktrees land in $WS/.worktrees
  new_repo "$WS"
  cd "$MAIN"
  # Fake gh. Every call but a view is logged to gh-calls. `pr view` answers $GH_PR_JSON and
  # `issue view` $GH_ISSUE_JSON through --jq. `pr list` answers $GH_MERGED_PRS_JSON for
  # --state merged and $GH_OPEN_PRS_JSON otherwise, and `pr create` prints pull request 9's URL.
  # `pr checks` takes its outcome from $GH_CHECKS, one word per call with the last repeating:
  # none, pending, fail or pass. `api` routes by method and path. A POST to issues creates issue 21
  # with database id 2100, and any other POST answers {}. A GET of sub_issues answers $GH_API_JSON,
  # one JSON array per page, of open issues $GH_OPEN_ISSUES_JSON, of blocked_by $GH_BLOCKERS_JSON,
  # and of issues/<n> its database id <n>00. `label list` answers $GH_LABELS_JSON.
  mkdir -p "$BATS_TEST_TMPDIR/bin"
  cat >"$BATS_TEST_TMPDIR/bin/gh" <<'EOF'
#!/usr/bin/env bash
answer() { # <json> <args...>: the json through the --jq among the args
  local json=$1 q=.
  shift
  while [ $# -gt 0 ]; do
    if [ "$1" = --jq ]; then q=$2; fi
    shift
  done
  jq -r "$q" <<<"$json"
}
case "$1 $2" in
  "pr view") answer "$GH_PR_JSON" "$@"; exit ;;
  "issue view") answer "$GH_ISSUE_JSON" "$@"; exit ;;
esac
echo "$*" >>"$BATS_TEST_TMPDIR/gh-calls"
case "$1 $2" in
  "pr list")
    case " $* " in
      *" --state merged "*) answer "${GH_MERGED_PRS_JSON:-[]}" "$@" ;;
      *) answer "${GH_OPEN_PRS_JSON:-[]}" "$@" ;;
    esac ;;
  "pr create") echo "https://github.com/o/r/pull/9" ;;
  "pr checks")
    read -ra outcomes <<<"${GH_CHECKS:-pass}"
    n=$(grep -c '^pr checks' "$BATS_TEST_TMPDIR/gh-calls")
    [ "$n" -le "${#outcomes[@]}" ] || n=${#outcomes[@]}
    case ${outcomes[n - 1]} in
      none) echo "no checks reported on the 'feat/x' branch" >&2; exit 1 ;;
      pending) echo "test	pending"; exit 8 ;;
      fail) echo "test	fail"; exit 1 ;;
      *) echo "test	pass" ;;
    esac ;;
  "api "*)
    path=$(printf '%s\n' "$@" | grep '^repos/' || true)
    case " $* " in *" --method POST "*) method=POST ;; *) method=GET ;; esac
    case $method:$path in
      POST:*/issues) answer '{"number":21,"id":2100}' "$@" ;;
      POST:*) answer '{}' "$@" ;;
      GET:*/sub_issues) answer "${GH_API_JSON:-[]}" "$@" ;;
      GET:*/issues\?*) answer "${GH_OPEN_ISSUES_JSON:-[]}" "$@" ;;
      GET:*/dependencies/blocked_by) answer "${GH_BLOCKERS_JSON:-[]}" "$@" ;;
      GET:*/issues/*) answer "{\"id\":${path##*/}00}" "$@" ;;
      *) echo "gh stub: unhandled $*" >&2; exit 1 ;;
    esac ;;
  "label list") answer "${GH_LABELS_JSON:-[]}" "$@" ;;
  "issue comment" | "issue close" | "label create") ;;
  *) echo "gh stub: unhandled $*" >&2; exit 1 ;;
esac
EOF
  chmod +x "$BATS_TEST_TMPDIR/bin/gh"
  export GH_ISSUE_JSON='{"number":12,"state":"OPEN"}' RFLOW_POLL_SECONDS=0
  PATH=$BATS_TEST_DIRNAME/../scripts:$BATS_TEST_TMPDIR/bin:$PATH
  TEMPLATE=$BATS_TEST_DIRNAME/../flows/setup/settings.json
  CALLS=$BATS_TEST_TMPDIR/gh-calls
}

# new_repo <parent>: a bare remote and a main checkout "proj" with one file, pushed like a clone.
new_repo() {
  REMOTE=$1/remote.git MAIN=$1/proj
  git init -q --bare "$REMOTE"
  git init -q "$MAIN"
  echo init >"$MAIN/init.txt"
  git -C "$MAIN" add -A
  git -C "$MAIN" commit -qm init
  git -C "$MAIN" remote add origin "$REMOTE"
  git -C "$MAIN" push -q -u origin main
  git -C "$MAIN" remote set-head origin --auto >/dev/null
}

commit() { echo "$2" >"$1/$2" && git -C "$1" add "$2" && git -C "$1" commit -qm "$2" "${@:3}"; }
remote_commit() { # another clone pushes a commit to main
  [ -d "$WS/other" ] || git clone -q "$REMOTE" "$WS/other"
  commit "$WS/other" "$1" && git -C "$WS/other" push -q
}
has() { [[ $output == *"$1"* ]] || {
  echo "output lacks '$1':"$'\n'"$output" >&2
  return 1
}; }
lacks() { [[ $output != *"$1"* ]] || {
  echo "output has '$1':"$'\n'"$output" >&2
  return 1
}; }
change() { # one commit in the current repo that appends a line to each named file
  local f
  for f; do echo x >>"$f"; done
  git add -A && git commit -qm "change $*"
}
branch_exists() { git -C "$MAIN" show-ref --verify --quiet "refs/heads/$1"; }
no_branch() { ! branch_exists "$1"; }
on_origin() { git -C "$REMOTE" show-ref --verify --quiet "refs/heads/$1"; }
not_on_origin() { ! on_origin "$1"; }
calls() { grep -c "^$1" "$CALLS" 2>/dev/null || true; } # how many gh calls began with <words>

# open_wt <open args...>: opens a worktree and prints only its path.
open_wt() { rflow open "$@" | sed -n 's/^worktree=//p'; }

# The state `open` and `status` print for a worktree on <branch> with <commits> and <uncommitted>.
state() {
  echo "worktree=$WS/.worktrees/proj-${1//\//-}
branch=$1
base=main
main_checkout=$MAIN
commits=${2:-0}
uncommitted=${3:-0}"
}

# Pull request #8 from feat/x, pushed to origin by another clone. gh reports state $1 (OPEN by
# default), cross-repository flag $2 (false by default) and base $3 (main by default).
pr_8() {
  git clone -q "$REMOTE" "$WS/other"
  git -C "$WS/other" checkout -q -b feat/x
  commit "$WS/other" pr.txt
  git -C "$WS/other" push -q origin feat/x
  PR_SHA=$(git -C "$WS/other" rev-parse HEAD)
  export GH_PR_JSON="{\"number\":8,\"headRefName\":\"feat/x\",\"baseRefName\":\"${3:-main}\",\"state\":\"${1:-OPEN}\",\"isCrossRepository\":${2:-false}}"
}
pr_8_moves() { commit "$WS/other" pr2.txt && git -C "$WS/other" push -q origin feat/x; } # someone pushes to it

# A worktree on feat/x with one commit to ship, entered, and a pull request body file.
shippable() {
  WT=$(open_wt feat x)
  commit "$WT" w.txt
  cd "$WT"
  BODY=$BATS_TEST_TMPDIR/body.md
  echo "Summary" >"$BODY"
}

@test "bad arguments are refused with the usage of the command they name" {
  # shellcheck disable=SC2086 # word splitting of $args is the point
  for args in "open" "open feat" "open pr" "open pr 1 2" "status x" "ship --bogus" "ship --title" "ship --body-file" \
    "close" "close a b" "frontier" "frontier 1 2" "resolve" "resolve 1" "resolve 1 a b" "resolve --not-planned 1" \
    "labels" "hotspots x" "hotspots 0" "hotspots 5 -1" "hotspots 1 2 3"; do
    run rflow $args
    [ "$status" -eq 1 ]
    has "usage:"
    has "  ${args%% *} "
    [ "${#lines[@]}" -le 3 ]
  done
  run rflow close
  has "close <branch>"
  lacks "hotspots"
}

@test "an unknown or missing command is refused with every command's usage" {
  for args in "" "tag" "sync" "reopen x" "checks"; do
    # shellcheck disable=SC2086
    run rflow $args
    [ "$status" -eq 1 ]
    has "open [--base <branch>] <type> <title...>"
    has "hotspots [commits] [count]"
  done
}

@test "help prints one line per command and succeeds" {
  run rflow help
  [ "$status" -eq 0 ]
  for line in "open [--base <branch>] <type> <title...>" "open pr <number|url>" "status" "ship [--title <title> --body-file <file>] [--no-pr]" \
    "close <branch>" "frontier <issue>" "resolve [--not-planned] <issue> <file>" "labels <label...>" \
    "hotspots [commits] [count]" "help"; do
    has "  $line  "
  done
  has "feat|fix|docs|refactor|chore|prototype"
}

@test "a command outside a repo fails" {
  mkdir "$BATS_TEST_TMPDIR/norepo"
  cd "$BATS_TEST_TMPDIR/norepo"
  for args in "open feat x" "status" "ship" "close feat/x" "hotspots"; do
    # shellcheck disable=SC2086
    run rflow $args
    [ "$status" -eq 1 ]
    has "rflow: not inside a git repository"
  done
}

@test "open names the branch from a slug of the title's first five words and prints the worktree's state" {
  run rflow open feat 'Add Dark-Mode toggle!! to the settings page'
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/add-dark-mode-toggle-to)" ]
  [ -d "$WS/.worktrees/proj-feat-add-dark-mode-toggle-to" ]
  branch_exists feat/add-dark-mode-toggle-to
}

@test "open keeps digits in the slug" {
  run rflow open docs 'audit 2026 10 17'
  [ "$status" -eq 0 ]
  [ "$output" = "$(state docs/audit-2026-10-17)" ]
}

@test "open takes each branch type" {
  for type in feat fix docs refactor chore prototype; do
    run rflow open "$type" x
    [ "$status" -eq 0 ]
    branch_exists "$type/x"
  done
}

@test "open refuses an unknown type or a title with no letters before pulling" {
  remote_commit r.txt
  before=$(git rev-parse main)
  run rflow open wip x
  [ "$status" -eq 1 ]
  has "type 'wip' is not one of feat|fix|docs|refactor|chore|prototype"
  run rflow open feat '!!!'
  [ "$status" -eq 1 ]
  has "no letters or digits"
  [ "$(git rev-parse main)" = "$before" ]
}

@test "open starts the branch from the fast-forwarded base" {
  remote_commit r.txt
  wt=$(open_wt feat x)
  [ "$(git -C "$wt" rev-parse HEAD)" = "$(git -C "$WS/other" rev-parse HEAD)" ]
}

@test "open --base starts a new branch from that local branch" {
  spec=$(open_wt feat spec)
  commit "$spec" s.txt
  wt=$(open_wt --base feat/spec feat 12 add login)
  [ "$wt" = "$WS/.worktrees/proj-feat-12-add-login" ]
  [ "$(git -C "$wt" rev-parse HEAD)" = "$(git -C "$spec" rev-parse HEAD)" ]
}

@test "open --base refuses a base branch that does not exist locally, before pulling" {
  run rflow open --base feat/missing feat x
  [ "$status" -eq 1 ]
  has "base branch feat/missing does not exist locally"
  no_branch feat/x
}

@test "open --base needs a type and a title" {
  run rflow open --base feat/spec feat
  [ "$status" -eq 1 ]
  has "usage"
}

@test "open refuses a main checkout off the default branch or detached" {
  git checkout -q -b feat/other
  run rflow open feat x
  [ "$status" -eq 1 ]
  has "is on feat/other; check out main there first"
  git checkout -q --detach
  run rflow open feat x
  [ "$status" -eq 1 ]
  has "detached HEAD"
  no_branch feat/x
}

@test "open works from inside another worktree" {
  cd "$(open_wt feat x)"
  run rflow open feat y
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/y)" ]
}

@test "open again prints the worktree that already holds the branch, with its commits and uncommitted files" {
  wt=$(open_wt feat x)
  commit "$wt" unpushed.txt
  echo u >"$wt/u.txt"
  before=$(git worktree list --porcelain)
  run rflow open feat x
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x 1 1)" ]
  [ "$(git worktree list --porcelain)" = "$before" ]
}

@test "open resumes a local branch whose worktree is gone, keeping its unpushed commits" {
  wt=$(open_wt feat x)
  commit "$wt" unpushed.txt
  local_sha=$(git -C "$wt" rev-parse HEAD)
  rm -rf "$wt" # as when a crashed session's worktree is lost
  run rflow open feat x
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x 1)" ]
  [ "$(git -C "$wt" rev-parse HEAD)" = "$local_sha" ]
}

@test "open resumes a branch only on origin, fetching it and tracking it" {
  git clone -q "$REMOTE" "$WS/other"
  git -C "$WS/other" checkout -q -b prototype/x
  commit "$WS/other" proto.txt
  git -C "$WS/other" push -q origin prototype/x
  run rflow open prototype x
  [ "$status" -eq 0 ]
  [ "$output" = "$(state prototype/x 1)" ]
  wt=$WS/.worktrees/proj-prototype-x
  [ "$(git -C "$wt" rev-parse HEAD)" = "$(git -C "$WS/other" rev-parse HEAD)" ]
  [ "$(git -C "$wt" rev-parse --abbrev-ref '@{upstream}')" = origin/prototype/x ]
}

@test "open starts fresh from the base when origin has deleted the branch, whatever a stale tracking ref says" {
  commit "$MAIN" old.txt
  git update-ref refs/remotes/origin/feat/x HEAD
  git reset -q --hard HEAD~1
  run rflow open feat x
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x)" ]
}

@test "open refuses a branch checked out outside rflow's worktrees" {
  git worktree add -q -b feat/x "$WS/elsewhere" HEAD
  run rflow open feat x
  [ "$status" -eq 1 ]
  has "feat/x is checked out at $WS/elsewhere, outside rflow's worktrees"
}

@test "open refuses an unregistered directory in its way and leaves it alone" {
  mkdir -p "$WS/.worktrees/proj-feat-z"
  echo keep >"$WS/.worktrees/proj-feat-z/notes.txt"
  run rflow open feat z
  [ "$status" -eq 1 ]
  has "already exists"
  [ -f "$WS/.worktrees/proj-feat-z/notes.txt" ]
  no_branch feat/z
}

@test "open works without an origin remote" {
  git remote remove origin
  wt=$(open_wt feat x)
  [ -d "$wt" ]
}

@test "open works with spaces in the paths" {
  new_repo "$BATS_TEST_TMPDIR/with space/ws"
  cd "$MAIN"
  wt=$(open_wt feat x)
  [ "$wt" = "$BATS_TEST_TMPDIR/with space/ws/.worktrees/proj-feat-x" ]
  cd "$wt"
  run rflow status
  has "main_checkout=$MAIN"
}

@test "open pr checks out the pull request's branch tracking origin" {
  pr_8
  run rflow open pr https://github.com/o/r/pull/8
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x 1)" ]
  wt=$WS/.worktrees/proj-feat-x
  [ "$(git -C "$wt" rev-parse HEAD)" = "$PR_SHA" ]
  [ "$(git -C "$wt" rev-parse --abbrev-ref '@{upstream}')" = origin/feat/x ]
}

@test "open pr reuses the rflow worktree that holds the branch, caught up to origin" {
  pr_8
  wt=$(open_wt feat x)
  pr_8_moves
  before=$(git worktree list --porcelain | grep -v '^HEAD ')
  run rflow open pr 8
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x 2)" ]
  [ "$(git -C "$wt" rev-parse HEAD)" = "$(git -C "$WS/other" rev-parse HEAD)" ]
  [ "$(git worktree list --porcelain | grep -v '^HEAD ')" = "$before" ]
}

@test "open pr refuses an rflow worktree whose branch has diverged from origin" {
  pr_8
  wt=$(open_wt feat x)
  commit "$wt" unpushed.txt
  pr_8_moves
  run rflow open pr 8
  [ "$status" -eq 1 ]
  has "feat/x has diverged from origin/feat/x"
}

@test "open pr adds the worktree on a local branch that has none, fast-forwarded to origin and tracking it" {
  pr_8
  git fetch -q origin feat/x
  git branch -q --no-track feat/x FETCH_HEAD
  pr_8_moves # the local branch falls behind
  run rflow open pr 8
  [ "$status" -eq 0 ]
  wt=$WS/.worktrees/proj-feat-x
  [ "$(git -C "$wt" branch --show-current)" = feat/x ]
  [ "$(git -C "$wt" rev-parse HEAD)" = "$(git -C "$WS/other" rev-parse HEAD)" ]
  [ "$(git -C "$wt" rev-parse --abbrev-ref '@{upstream}')" = origin/feat/x ]
}

@test "open pr keeps a local branch's unpushed commits" {
  pr_8
  git fetch -q origin feat/x
  git branch -q --no-track feat/x FETCH_HEAD
  git checkout -q feat/x && commit "$MAIN" unpushed.txt && git checkout -q main
  local_sha=$(git rev-parse feat/x)
  wt=$(open_wt pr 8)
  [ "$(git -C "$wt" rev-parse HEAD)" = "$local_sha" ]
  [ "$(git -C "$wt" rev-parse --abbrev-ref '@{upstream}')" = origin/feat/x ]
}

@test "open pr refuses a local branch that has diverged from origin" {
  pr_8
  git fetch -q origin feat/x
  git branch -q --no-track feat/x FETCH_HEAD
  git checkout -q feat/x && commit "$MAIN" unpushed.txt && git checkout -q main
  pr_8_moves
  run rflow open pr 8
  [ "$status" -eq 1 ]
  has "feat/x has diverged from origin/feat/x"
  [ ! -e "$WS/.worktrees/proj-feat-x" ]
}

@test "open pr fast-forwards the default branch" {
  pr_8
  git -C "$WS/other" checkout -q main
  commit "$WS/other" r.txt && git -C "$WS/other" push -q
  run rflow open pr 8
  [ "$status" -eq 0 ]
  [ "$(git rev-parse main)" = "$(git -C "$WS/other" rev-parse HEAD)" ]
}

@test "open pr refuses a pull request that targets a branch other than the default" {
  pr_8 OPEN false release
  run rflow open pr 8
  [ "$status" -eq 1 ]
  has "#8 targets release, not main"
  no_branch feat/x
  [ ! -e "$WS/.worktrees/proj-feat-x" ]
}

@test "open pr refuses a fork's pull request" {
  pr_8 OPEN true
  run rflow open pr 8
  [ "$status" -eq 1 ]
  has "#8 comes from a fork"
  no_branch feat/x
  [ ! -e "$WS/.worktrees/proj-feat-x" ]
}

@test "open pr refuses a closed or a merged pull request" {
  pr_8 CLOSED
  run rflow open pr 8
  [ "$status" -eq 1 ]
  has "#8 is closed"
  export GH_PR_JSON=${GH_PR_JSON/CLOSED/MERGED}
  run rflow open pr 8
  [ "$status" -eq 1 ]
  has "#8 is merged"
  no_branch feat/x
  [ ! -e "$WS/.worktrees/proj-feat-x" ]
}

@test "status prints the worktree's state, with its uncommitted files and its ticket and spec refs" {
  wt=$(open_wt feat x)
  commit "$wt" a.txt --trailer "Ticket: #42"
  commit "$wt" b.txt
  commit "$wt" c.txt --trailer "Ticket: #43" --trailer "Spec: #40"
  commit "$wt" d.txt --trailer "Ticket: #42"
  echo edit >>"$wt/a.txt"
  echo new >"$wt/new.txt"
  mkdir "$wt/sub"
  cd "$wt/sub"
  run rflow status
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x 4 2)
ref=#40
ref=#42
ref=#43" ]
}

@test "status fails outside an rflow worktree, or in one with a detached HEAD" {
  run rflow status
  [ "$status" -eq 1 ]
  has "not an rflow worktree"
  cd "$(open_wt feat x)"
  git checkout -q --detach
  run rflow status
  [ "$status" -eq 1 ]
  has "detached HEAD"
}

@test "status fails when the main checkout is detached" {
  wt=$(open_wt feat x)
  git checkout -q --detach
  cd "$wt"
  run rflow status
  [ "$status" -eq 1 ]
  has "detached HEAD"
}

@test "ship pushes the branch, opens its pull request from the title and body, and waits for the checks" {
  shippable
  out=$(rflow ship --title 'Add x' --body-file "$BODY" 2>/dev/null)
  [ "$out" = "pr=https://github.com/o/r/pull/9
checks=pass" ]
  [ "$(git -C "$REMOTE" rev-parse feat/x)" = "$(git rev-parse HEAD)" ]
  [ "$(git rev-parse --abbrev-ref '@{upstream}')" = origin/feat/x ]
  grep -qxF "pr create --base main --head feat/x --title Add x --body-file $BODY" "$CALLS"
}

@test "ship again pushes a fix to the open pull request and opens no second one" {
  shippable
  export GH_OPEN_PRS_JSON='[{"url":"https://github.com/o/r/pull/8"}]'
  commit "$WT" fix.txt
  run rflow ship --title 'Add x' --body-file "$BODY"
  [ "$status" -eq 0 ]
  has "pr=https://github.com/o/r/pull/8"
  has "checks=pass"
  [ "$(git -C "$REMOTE" rev-parse feat/x)" = "$(git rev-parse HEAD)" ]
  [ "$(calls 'pr create')" -eq 0 ]
  grep -qxF "pr checks https://github.com/o/r/pull/8" "$CALLS"
}

@test "ship pushes, then refuses a branch with no pull request and no title or body, naming the flags" {
  shippable
  for args in "" "--title x" "--body-file $BODY"; do
    # shellcheck disable=SC2086
    run rflow ship $args
    [ "$status" -eq 1 ]
    has "no open pull request"
    has "rflow ship --title '<title>' --body-file <file>"
  done
  on_origin feat/x
  [ "$(calls 'pr create')" -eq 0 ]
}

@test "ship refuses a missing or empty body file before pushing" {
  shippable
  : >"$BODY"
  for file in "$BODY" "$BATS_TEST_TMPDIR/none.md"; do
    run rflow ship --title x --body-file "$file"
    [ "$status" -eq 1 ]
    has "is missing or empty"
  done
  not_on_origin feat/x
}

@test "ship refuses uncommitted changes before pushing" {
  shippable
  echo u >untracked.txt
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 1 ]
  has "has uncommitted changes; commit or discard them"
  not_on_origin feat/x
}

@test "ship ships nothing from a branch with no commits beyond the base" {
  cd "$(open_wt docs x)"
  run rflow ship
  [ "$status" -eq 0 ]
  has "nothing was shipped"
  has "pr=none"
  has "checks=none"
  not_on_origin docs/x
  [ ! -e "$CALLS" ]
}

@test "ship --no-pr only pushes" {
  WT=$(open_wt prototype x)
  commit "$WT" w.txt
  cd "$WT"
  out=$(rflow ship --no-pr 2>/dev/null)
  [ "$out" = "pr=none
checks=none" ]
  [ "$(git -C "$REMOTE" rev-parse prototype/x)" = "$(git rev-parse HEAD)" ]
  [ ! -e "$CALLS" ]
}

@test "ship refuses a push that origin rejects, naming the merge" {
  pr_8
  cd "$(open_wt pr 8)"
  commit . local.txt
  pr_8_moves
  run rflow ship
  [ "$status" -eq 1 ]
  has "could not push feat/x"
  has "merge origin/feat/x into it"
}

@test "ship fails outside an rflow worktree, or without an origin remote" {
  run rflow ship
  [ "$status" -eq 1 ]
  has "not an rflow worktree"
  git remote remove origin
  shippable
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 1 ]
  has "no origin remote"
}

@test "ship asks again while CI has not registered its runs or a check is pending" {
  shippable
  export GH_CHECKS="none none pending pending pass"
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 0 ]
  has "checks=pass"
  [ "$(calls 'pr checks')" -eq 5 ]
}

@test "ship passes a branch that never reports checks, after six polls" {
  shippable
  export GH_CHECKS=none
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 0 ]
  has "checks=none"
  [ "$(calls 'pr checks')" -eq 6 ]
}

@test "ship fails when a check fails, printing the checks and naming the rerun" {
  shippable
  export GH_CHECKS="pending fail"
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 1 ]
  has "pr=https://github.com/o/r/pull/9"
  has "test	fail"
  has "run rflow ship again"
  lacks "checks="
}

@test "ship stops waiting on checks that stay pending, naming the rerun" {
  shippable
  export GH_CHECKS=pending
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 1 ]
  has "still pending"
  has "run rflow ship again"
  [ "$(calls 'pr checks')" -eq 180 ]
}

@test "close keeps a branch with commits on neither the base nor its upstream, naming ship" {
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  run rflow close feat/x
  [ "$status" -eq 1 ]
  has "kept its worktree and branch"
  has "rflow ship"
  [ -d "$wt" ]
  git -C "$wt" push -q -u origin feat/x
  commit "$wt" w2.txt
  run rflow close feat/x
  [ "$status" -eq 1 ]
  git push -q origin --delete feat/x # as when a squash merge deletes the upstream
  run rflow close feat/x
  [ "$status" -eq 1 ]
  [ -d "$wt" ]
  branch_exists feat/x
}

@test "close removes a branch whose tip a merged pull request took, as after a squash merge deleted the upstream" {
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  merged=$(git -C "$wt" rev-parse HEAD)
  export GH_MERGED_PRS_JSON="[{\"headRefOid\":\"$merged\"}]"
  commit "$wt" later.txt
  run rflow close feat/x
  [ "$status" -eq 1 ] # the merged pull request lacks the later commit
  git -C "$wt" reset -q --hard HEAD~1
  run rflow close feat/x
  [ "$status" -eq 0 ]
  [ ! -e "$wt" ]
  no_branch feat/x
}

@test "close removes a branch with no commits" {
  wt=$(open_wt docs x)
  run rflow close docs/x
  [ "$status" -eq 0 ]
  [ "$output" = "removed $wt and branch docs/x" ]
  [ ! -e "$wt" ]
  no_branch docs/x
  [ ! -e "$CALLS" ]
}

@test "close removes a shipped branch" {
  shippable
  rflow ship --title x --body-file "$BODY"
  cd "$MAIN"
  run rflow close feat/x
  [ "$status" -eq 0 ]
  [ ! -e "$WT" ]
  no_branch feat/x
  on_origin feat/x
}

@test "close removes a locally merged branch from inside its worktree, even when its upstream is behind" {
  wt=$(open_wt feat x)
  commit "$wt" 1.txt
  git -C "$wt" push -q -u origin feat/x
  commit "$wt" 2.txt
  git merge -q --no-ff feat/x -m merge
  cd "$wt"
  run rflow close feat/x
  [ "$status" -eq 0 ]
  [ ! -e "$wt" ]
  no_branch feat/x
}

@test "close removes a branch merged into the branch of the worktree it runs in, as after a spec merges a developer's branch" {
  spec=$(open_wt feat spec)
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  git -C "$spec" merge -q --no-ff feat/x -m merge
  run rflow close feat/x
  [ "$status" -eq 1 ] # from the main checkout, main lacks the commit
  has "nor main"
  [ -d "$wt" ]
  cd "$spec"
  run rflow close feat/x
  [ "$status" -eq 0 ]
  [ ! -e "$wt" ]
  no_branch feat/x
  [ -f "$spec/w.txt" ]
}

@test "close keeps a branch that another local branch holds when close runs elsewhere" {
  spec=$(open_wt feat spec)
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  git -C "$spec" merge -q --no-ff feat/x -m merge
  other=$(open_wt feat other)
  cd "$other"
  run rflow close feat/x
  [ "$status" -eq 1 ]
  has "nor feat/other"
  branch_exists feat/x
}

@test "close refuses a worktree with uncommitted files" {
  wt=$(open_wt feat x)
  echo u >"$wt/untracked.txt"
  run rflow close feat/x
  [ "$status" -ne 0 ]
  [ -d "$wt" ]
  branch_exists feat/x
}

@test "close deletes a branch whose worktree directory is gone" {
  wt=$(open_wt feat x)
  rm -rf "$wt"
  run rflow close feat/x
  [ "$status" -eq 0 ]
  no_branch feat/x
}

@test "close finds the worktree by branch, not by a path that another branch shares" {
  wt=$(open_wt feat x)
  git branch feat-x
  run rflow close feat-x
  [ "$status" -eq 0 ]
  [ -d "$wt" ]
  branch_exists feat/x
}

@test "close refuses a branch that does not exist" {
  run rflow close feat/none
  [ "$status" -eq 1 ]
  has "branch feat/none does not exist"
}

# child <number> <state> <open blockers> <assignees> [label...]: one sub-issue as GitHub's REST API lists it.
child() {
  jq -nc --argjson n "$1" --arg s "$2" --argjson b "$3" --argjson a "$4" '$ARGS.positional as $l |
    {number: $n, state: $s, title: "Ticket \($n)", issue_dependencies_summary: {blocked_by: $b},
     assignees: [range($a) | {login: "u\(.)"}], labels: [$l[] | {name: .}]}' --args "${@:5}"
}

@test "frontier prints the open count, then each free child's number, labels and title in sub-issue order across pages" {
  GH_API_JSON="[$(child 31 open 0 0 wayfinder:grilling),$(child 25 open 0 0 bug wayfinder:research)]
[$(child 28 open 0 0)]"
  export GH_API_JSON
  run rflow frontier 22
  [ "$status" -eq 0 ]
  [ "$output" = "open=3
31	wayfinder:grilling	Ticket 31
25	bug,wayfinder:research	Ticket 25
28		Ticket 28" ]
  grep -q -- "--paginate" "$CALLS"
  grep -q "repos/{owner}/{repo}/issues/22/sub_issues" "$CALLS"
}

@test "frontier leaves out closed, blocked and assigned children, still counting the open ones" {
  GH_API_JSON="[$(child 23 closed 0 0),$(child 24 open 1 0),$(child 25 open 0 1),$(child 26 open 0 0 ready-for-agent)]"
  export GH_API_JSON
  run rflow frontier 22
  [ "$status" -eq 0 ]
  [ "$output" = "open=3
26	ready-for-agent	Ticket 26" ]
}

@test "frontier prints open=0 and no lines for a parent with no open children" {
  for json in "[$(child 23 closed 0 0)]" "[]"; do
    export GH_API_JSON=$json
    run rflow frontier 22
    [ "$status" -eq 0 ]
    [ "$output" = "open=0" ]
  done
}

@test "frontier prints no count when gh fails, so a failed call never reads as a finished parent" {
  export GH_API_JSON='not json'
  run rflow frontier 22
  [ "$status" -ne 0 ]
  lacks "open="
}

@test "frontier takes only an issue number" {
  run rflow frontier '#22'
  [ "$status" -eq 1 ]
  has "frontier takes an issue number"
}

@test "resolve posts the file as a comment, then closes the issue as completed" {
  echo "Decided: yes." >"$BATS_TEST_TMPDIR/note.md"
  run rflow resolve 12 "$BATS_TEST_TMPDIR/note.md"
  [ "$status" -eq 0 ]
  [ "$(cat "$CALLS")" = "issue comment 12 --body-file $BATS_TEST_TMPDIR/note.md
issue close 12 --reason completed" ]
}

@test "resolve --not-planned closes the issue as not planned" {
  echo "Out of scope." >"$BATS_TEST_TMPDIR/note.md"
  run rflow resolve --not-planned 12 "$BATS_TEST_TMPDIR/note.md"
  [ "$status" -eq 0 ]
  [ "$(tail -n 1 "$CALLS")" = "issue close 12 --reason not planned" ]
}

@test "resolve refuses a missing or empty file before calling gh" {
  run rflow resolve 12 "$BATS_TEST_TMPDIR/none.md"
  [ "$status" -eq 1 ]
  has "none.md is missing or empty"
  : >"$BATS_TEST_TMPDIR/empty.md"
  run rflow resolve --not-planned 12 "$BATS_TEST_TMPDIR/empty.md"
  [ "$status" -eq 1 ]
  has "empty.md is missing or empty"
  [ ! -e "$CALLS" ]
}

@test "resolve refuses an issue that is already closed, so a second run posts no second comment" {
  echo "Decided: yes." >"$BATS_TEST_TMPDIR/note.md"
  export GH_ISSUE_JSON='{"number":12,"state":"CLOSED"}'
  run rflow resolve 12 "$BATS_TEST_TMPDIR/note.md"
  [ "$status" -eq 1 ]
  has "issue #12 is already closed"
  [ ! -e "$CALLS" ]
}

@test "labels creates only the named labels the repo lacks" {
  export GH_LABELS_JSON='[{"name":"bug","color":"ff0000"},{"name":"wayfinder:map"},{"name":"question"}]'
  run rflow labels bug wayfinder:map wayfinder:task 'needs triage'
  [ "$status" -eq 0 ]
  [ "$output" = "created wayfinder:task
created needs triage" ]
  [ "$(grep '^label create' "$CALLS")" = "label create wayfinder:task
label create needs triage" ]
}

@test "labels fails with gh's message in a repo with no GitHub remote" {
  mkdir "$BATS_TEST_TMPDIR/no-remote"
  printf '#!/usr/bin/env bash\necho "no git remotes found" >&2\nexit 1\n' >"$BATS_TEST_TMPDIR/no-remote/gh"
  chmod +x "$BATS_TEST_TMPDIR/no-remote/gh"
  PATH=$BATS_TEST_TMPDIR/no-remote:$PATH run rflow labels bug
  [ "$status" -ne 0 ]
  has "no git remotes found"
  lacks "created"
}

@test "ticket opens an issue from the title and body, labels it and prints its number" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  run rflow ticket --label type:implementation --label 'session:afk' --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 0 ]
  [ "$output" = "issue=21" ]
  grep -qF -- "--method POST repos/{owner}/{repo}/issues -f title=Add login -F body=@$BATS_TEST_TMPDIR/body.md" "$CALLS"
  grep -qF -- "--method POST repos/{owner}/{repo}/issues/21/labels -f labels[]=type:implementation -f labels[]=session:afk" "$CALLS"
  run ! grep -q "sub_issues\|blocked_by" "$CALLS"
}

@test "ticket makes the issue a sub-issue of the parent and blocked by each blocker, by database id" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  run rflow ticket --parent 22 --blocked-by 19 --blocked-by 20 --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 0 ]
  [ "$output" = "issue=21" ]
  grep -qF -- "--method POST repos/{owner}/{repo}/issues/22/sub_issues -F sub_issue_id=2100" "$CALLS"
  grep -qF -- "--method POST repos/{owner}/{repo}/issues/21/dependencies/blocked_by -F issue_id=1900" "$CALLS"
  grep -qF -- "--method POST repos/{owner}/{repo}/issues/21/dependencies/blocked_by -F issue_id=2000" "$CALLS"
  run ! grep -q "/labels" "$CALLS"
}

@test "ticket run again reuses the open issue with the same title and adds only the links it lacks" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  export GH_OPEN_ISSUES_JSON='[{"number":18,"id":1800,"title":"Add login","pull_request":{}},{"number":16,"id":1600,"title":"Add login form"},{"number":17,"id":1700,"title":"Add login"}]'
  export GH_API_JSON='[{"number":17}]' GH_BLOCKERS_JSON='[{"number":19}]'
  run rflow ticket --parent 22 --blocked-by 19 --blocked-by 20 --label session:afk --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 0 ]
  [ "$output" = "issue=17" ]
  run ! grep -qF "title=Add login" "$CALLS"
  run ! grep -qF "sub_issue_id=" "$CALLS"
  [ "$(grep -c "dependencies/blocked_by -F" "$CALLS")" -eq 1 ]
  grep -qF "issues/17/dependencies/blocked_by -F issue_id=2000" "$CALLS"
  grep -qF "issues/17/labels -f labels[]=session:afk" "$CALLS"
}

@test "ticket refuses a missing or empty body file and a title with a tab or newline before calling gh" {
  run rflow ticket --title 'Add login' --body-file "$BATS_TEST_TMPDIR/none.md"
  [ "$status" -eq 1 ]
  has "none.md is missing or empty"
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  for title in $'Add\tlogin' $'Add\nlogin'; do
    run rflow ticket --title "$title" --body-file "$BATS_TEST_TMPDIR/body.md"
    [ "$status" -eq 1 ]
    has "tab or newline"
  done
  [ ! -e "$CALLS" ]
}

@test "ticket takes only issue numbers for the parent and blockers" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  run rflow ticket --parent '#22' --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 1 ]
  has "ticket takes an issue number, not '#22'"
  run rflow ticket --blocked-by '19 20' --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 1 ]
  has "ticket takes an issue number, not '19 20'"
  [ ! -e "$CALLS" ]
}

@test "ticket needs a title and a body file" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  run rflow ticket --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 1 ]
  has "  ticket "
  run rflow ticket --title 'Add login'
  [ "$status" -eq 1 ]
  has "  ticket "
}

@test "the settings template allows research subagents' tools and nothing that writes to GitHub or names the script" {
  [ "$(jq -c .permissions.allow "$TEMPLATE")" = \
    '["WebSearch","WebFetch","Edit(//tmp/rflow/**)","Read(//tmp/rflow/**)","Bash(gh issue view *)"]' ]
}

@test "the settings template registers the rflow marketplace and no other" {
  [ "$(jq -c '.extraKnownMarketplaces | keys' "$TEMPLATE")" = '["rflow"]' ]
}

@test "hotspots prints the most changed files first, ties in path order" {
  change a b c
  change b c
  change c
  run rflow hotspots
  [ "$status" -eq 0 ]
  [ "$output" = $'c\nb\na\ninit.txt' ]
}

@test "hotspots looks at the last 100 commits and prints at most 20 files by default" {
  change aold # would sort first among ties if the window took 101 commits
  for i in $(seq 1 25); do change "f$i"; done
  for _ in $(seq 1 75); do change f1; done
  run rflow hotspots
  [ "$status" -eq 0 ]
  [ "${#lines[@]}" -eq 20 ]
  [ "${lines[0]}" = f1 ]
  [[ $output != *aold* ]]
}

@test "hotspots takes the commit window and the file count as arguments" {
  change a
  change b
  change c
  change c
  run rflow hotspots 3
  [ "$status" -eq 0 ]
  [ "$output" = $'c\nb' ]
  run rflow hotspots 3 1
  [ "$status" -eq 0 ]
  [ "$output" = c ]
}

@test "hotspots uses the whole history when it is shorter than the window" {
  change a
  run rflow hotspots 5
  [ "$status" -eq 0 ]
  [ "$output" = $'a\ninit.txt' ]
}

@test "hotspots leaves out files deleted or renamed since they changed" {
  change gone moved b
  change gone moved
  git rm -q gone
  git mv moved renamed
  git commit -qm "delete gone, rename moved"
  run rflow hotspots
  [ "$status" -eq 0 ]
  [ "$output" = $'b\ninit.txt\nrenamed' ]
}

@test "hotspots prints paths from the repo root when run in a subdirectory" {
  change a
  mkdir sub && cd sub
  run rflow hotspots
  [ "$status" -eq 0 ]
  [ "$output" = $'a\ninit.txt' ]
}

@test "hotspots outside a repo fails" {
  mkdir "$BATS_TEST_TMPDIR/norepo"
  cd "$BATS_TEST_TMPDIR/norepo"
  run rflow hotspots
  [ "$status" -eq 1 ]
  has "rflow: not inside a git repository"
}

@test "hotspots in a repo with no commits fails" {
  git init -q "$BATS_TEST_TMPDIR/empty"
  cd "$BATS_TEST_TMPDIR/empty"
  run rflow hotspots
  [ "$status" -eq 1 ]
  has "rflow: no commits yet"
}
