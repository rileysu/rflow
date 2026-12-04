#!/usr/bin/env bats
# shellcheck disable=SC2030,SC2031,SC2164 # bats runs each test in a subshell under set -e
# Tests for scripts/rflow in throwaway repos, each with a bare remote and a fake gh.

bats_require_minimum_version 1.5.0

setup() {
  BATS_TEST_TMPDIR=$(cd "$BATS_TEST_TMPDIR" && pwd -P) # git prints real paths, and macOS links /var to /private/var
  export GIT_CONFIG_GLOBAL=$BATS_TEST_TMPDIR/gitconfig GIT_CONFIG_NOSYSTEM=1
  git config --global user.name rflow-test
  git config --global user.email test@example.com
  git config --global init.defaultBranch main
  WS=$BATS_TEST_TMPDIR/ws # parent of the main checkout; worktrees land in $WS/.worktrees
  new_repo "$WS"
  cd "$MAIN"
  # Fake gh. Every call but a view is logged to gh-calls. `pr view` answers $GH_PR_JSON, or else
  # HEAD as the head commit, and `issue view <n>` $GH_ISSUE_<n> when it is set and $GH_ISSUE_JSON
  # otherwise, through --jq. `pr list` answers
  # $GH_MERGED_PRS_JSON for --state merged and $GH_OPEN_PRS_JSON otherwise, and `pr create` prints
  # pull request 9's URL. `pr checks` takes its bucket from $GH_CHECKS, one word per call with the
  # last repeating: none (no checks reported), error (a failed call), or a bucket such as pending,
  # fail, cancel, skipping or pass. The first $GH_STALE_VIEWS views answer the previous commit,
  # whose checks failed. `api` routes by method and path. A POST to issues creates issue 21 with
  # database id 2100, a POST to labels fails when $GH_LABELS_FAIL is set, and any other POST answers {}. A GET of a page of 100 sub_issues answers
  # $GH_API_JSON, one JSON array per page, of open issues $GH_OPEN_ISSUES_JSON, of issue <n>'s
  # blocked_by $GH_BLOCKERS_<n> or else $GH_BLOCKERS_JSON, of labels $GH_LABELS_JSON, of a parent
  # $GH_PARENT_JSON or else HTTP 404 as for an issue with no parent, and of issues/<n> its database id <n>00. `api user` answers $GH_USER_JSON or else the login "me". An
  # `issue edit` fails when $GH_EDIT_FAILS is set, and once one is logged, `issue view` answers
  # $GH_EDITED_ISSUE_JSON when it is set. `pr view` writes a hint to stderr when $GH_HINT is set,
  # as gh 2.106 does beside its answer.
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
views=$BATS_TEST_TMPDIR/pr-views
stale() { [ -n "${GH_STALE_VIEWS:-}" ] && [ "$(cat "$views" 2>/dev/null | wc -l)" -le "$GH_STALE_VIEWS" ]; }
case "$1 $2" in
  "pr view")
    echo >>"$views"
    [ -z "${GH_HINT:-}" ] || echo "hint: use gh event listen instead of polling" >&2
    if stale; then head=previous; else head=$(git rev-parse HEAD); fi
    answer "${GH_PR_JSON:-"{\"headRefOid\":\"$head\"}"}" "$@"; exit ;;
  "issue view")
    own=
    [[ $3 =~ ^[0-9]+$ ]] && own=GH_ISSUE_$3
    if [ -n "$own" ] && [ -n "${!own:-}" ]; then answer "${!own}" "$@"
    elif grep -qs '^issue edit' "$BATS_TEST_TMPDIR/gh-calls"; then answer "${GH_EDITED_ISSUE_JSON:-$GH_ISSUE_JSON}" "$@"
    else answer "$GH_ISSUE_JSON" "$@"; fi
    exit ;;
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
    bucket=${outcomes[n - 1]}
    ! stale || bucket=fail
    case $bucket in
      none) echo "no checks reported on the 'feat/x' branch" >&2; exit 1 ;;
      error) echo "HTTP 502: Bad Gateway" >&2; exit 1 ;;
      *) answer "[{\"name\":\"test\",\"bucket\":\"$bucket\"}]" "$@" ;;
    esac ;;
  "api user") answer "${GH_USER_JSON:-"{\"login\":\"me\"}"}" "$@" ;;
  "api "*)
    path=$(printf '%s\n' "$@" | grep '^repos/' || true)
    case " $* " in *" --method POST "*) method=POST ;; *) method=GET ;; esac
    case $method:$path in
      POST:*/issues) answer '{"number":21,"id":2100}' "$@" ;;
      POST:*/labels) [ -z "${GH_LABELS_FAIL:-}" ] || { echo "HTTP 403: Must have triage access" >&2; exit 1; }; answer '{}' "$@" ;;
      POST:*) answer '{}' "$@" ;;
      GET:*/sub_issues\?per_page=100) answer "${GH_API_JSON:-[]}" "$@" ;;
      GET:*/blocked_by\?per_page=100)
        n=${path%/dependencies/*} && blockers=GH_BLOCKERS_${n##*/}
        answer "${!blockers:-${GH_BLOCKERS_JSON:-[]}}" "$@" ;;
      GET:*/labels\?per_page=100) answer "${GH_LABELS_JSON:-[]}" "$@" ;;
      GET:*/parent)
        [ -n "${GH_PARENT_JSON:-}" ] || { echo "gh: No parent issue found (HTTP 404)" >&2; exit 1; }
        answer "$GH_PARENT_JSON" "$@" ;;
      GET:*/issues\?*per_page=100) answer "${GH_OPEN_ISSUES_JSON:-[]}" "$@" ;;
      GET:*/issues/*) answer "{\"id\":${path##*/}00}" "$@" ;;
      *) echo "gh stub: unhandled $*" >&2; exit 1 ;;
    esac ;;
  "issue edit") [ -z "${GH_EDIT_FAILS:-}" ] || exit 1 ;;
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
    "close" "close a b" "merge" "merge x --bogus" "merge x --trailer" "graph" "graph 1 2" "claim" "claim 1 2" "resolve" "resolve 1" "resolve 1 a b" "resolve --not-planned 1" "resolve --parent-label type:batch 1" "resolve --bogus 1 a" \
    "resolve --parent-label" "resolve --parent-label type:batch 1 a" "resolve --parent-body-file b.md 1 a" "release" "release 1" "release 1 a b" \
    "ticket" "ticket --title" "ticket --bogus x" "labels" "hotspots x" "hotspots 0" "hotspots 5 -1" "hotspots 1 2 3"; do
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
    "close <branch>" "merge <branch> [--trailer <trailer>]..." "graph <issue>" "claim <issue>" "release <issue> <file>" "resolve [--not-planned] [--parent-label <label> --parent-body-file <file>] <issue> <file>" \
    "ticket [--repo <owner/name>] [--parent <issue>] [--blocked-by <issue>]... [--label <label>]... --title <title> --body-file <file>" "labels <label...>" \
    "hotspots [commits] [count]" "help"; do
    has "  $line  "
  done
  has "feat|fix|docs|refactor|chore|prototype"
}

@test "a command outside a repo fails" {
  mkdir "$BATS_TEST_TMPDIR/norepo"
  cd "$BATS_TEST_TMPDIR/norepo"
  for args in "open feat x" "status" "ship" "close feat/x" "merge feat/x" "hotspots"; do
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

@test "open starts afresh from the base a branch that a merged pull request took and left on origin, deleting it there" {
  wt=$(open_wt chore rflow setup)
  commit "$wt" first.txt
  git -C "$wt" push -q -u origin chore/rflow-setup
  tip=$(git -C "$wt" rev-parse HEAD)
  export GH_MERGED_PRS_JSON="[{\"headRefOid\":\"$tip\"}]"
  rflow close chore/rflow-setup
  remote_commit later.txt # the squash merge, and a commit after it
  run --separate-stderr rflow open chore rflow setup
  [ "$status" -eq 0 ]
  [ "$output" = "$(state chore/rflow-setup)" ]
  [[ $stderr == *"rflow: chore/rflow-setup was merged, so rflow deleted it on origin"* ]]
  [[ $stderr == *"rflow: chore/rflow-setup holds no unmerged work, so it starts afresh from main"* ]]
  [ -e "$wt/later.txt" ]
  [ ! -e "$wt/first.txt" ]
  not_on_origin chore/rflow-setup
  run ! git -C "$wt" config --get branch.chore/rflow-setup.merge
}

@test "open starts afresh a local branch whose commits are all on the base and that no worktree holds" {
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  git merge -q --ff-only feat/x
  git worktree remove "$wt"
  commit "$MAIN" later.txt
  run --separate-stderr rflow open feat x
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x)" ]
  [ "$(git -C "$wt" rev-parse HEAD)" = "$(git rev-parse main)" ]
  [[ $stderr != *"deleted it on origin"* ]]
}

@test "open resumes a branch on origin with no commits beyond the base and no merged pull request, as a teammate's new branch" {
  git clone -q "$REMOTE" "$WS/other"
  git -C "$WS/other" push -q origin HEAD:refs/heads/feat/x
  run rflow open feat x
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x)" ]
  on_origin feat/x
}

@test "open keeps a merged branch on origin that someone pushed to after open fetched it" {
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  git -C "$wt" push -q -u origin feat/x
  tip=$(git -C "$wt" rev-parse HEAD)
  export GH_MERGED_PRS_JSON="[{\"headRefOid\":\"$tip\"}]"
  git worktree remove "$wt"
  git clone -q "$REMOTE" "$WS/other"
  git -C "$WS/other" checkout -q feat/x
  commit "$WS/other" moved.txt
  # A git that pushes the other clone's commit just before the delete reaches origin.
  mkdir "$BATS_TEST_TMPDIR/race"
  printf '#!/usr/bin/env bash\ncase " $* " in *" --delete "*) %q -C %q push -q origin feat/x ;; esac\nexec %q "$@"\n' \
    "$(command -v git)" "$WS/other" "$(command -v git)" >"$BATS_TEST_TMPDIR/race/git"
  chmod +x "$BATS_TEST_TMPDIR/race/git"
  PATH=$BATS_TEST_TMPDIR/race:$PATH run rflow open feat x
  [ "$status" -eq 1 ]
  has "could not delete the merged branch feat/x on origin"
  [ "$(git -C "$REMOTE" rev-parse feat/x)" = "$(git -C "$WS/other" rev-parse HEAD)" ]
  branch_exists feat/x
}

@test "open resumes a merged branch that a worktree still holds" {
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  git -C "$wt" push -q -u origin feat/x
  tip=$(git -C "$wt" rev-parse HEAD)
  export GH_MERGED_PRS_JSON="[{\"headRefOid\":\"$tip\"}]"
  run rflow open feat x
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x 1)" ]
  on_origin feat/x
}

@test "open resumes a branch on origin with a commit its merged pull request lacks" {
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  tip=$(git -C "$wt" rev-parse HEAD)
  export GH_MERGED_PRS_JSON="[{\"headRefOid\":\"$tip\"}]"
  commit "$wt" after-merge.txt
  git -C "$wt" push -q -u origin feat/x
  git worktree remove "$wt"
  git branch -q -D feat/x
  run rflow open feat x
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x 2)" ]
  on_origin feat/x
}

@test "open keeps a merged branch it cannot delete on origin, naming the push" {
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  git -C "$wt" push -q -u origin feat/x
  tip=$(git -C "$wt" rev-parse HEAD)
  export GH_MERGED_PRS_JSON="[{\"headRefOid\":\"$tip\"}]"
  git worktree remove "$wt"
  git -C "$REMOTE" config receive.denyDeletes true
  run rflow open feat x
  [ "$status" -eq 1 ]
  has "could not delete the merged branch feat/x on origin"
  branch_exists feat/x
  on_origin feat/x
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

@test "open refuses to start a branch afresh when origin cannot be reached" {
  git branch -q --unset-upstream main # so open does not stop earlier at the pull
  git remote set-url origin "$WS/unreachable.git"
  run rflow open feat x
  [ "$status" -eq 1 ]
  has "could not reach origin to look for feat/x"
  no_branch feat/x
}

@test "open resumes a local branch when origin cannot be reached, keeping its commits" {
  wt=$(open_wt feat x)
  commit "$wt" unpushed.txt
  rm -rf "$wt"
  git branch -q --unset-upstream main # so open does not stop earlier at the pull
  git remote set-url origin "$WS/unreachable.git"
  run --separate-stderr rflow open feat x
  [ "$status" -eq 0 ]
  [ "$output" = "$(state feat/x 1)" ]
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
  grep -qF "pr checks https://github.com/o/r/pull/8 " "$CALLS"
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
  has "fail	test"
  has "run rflow ship again"
  lacks "checks="
}

@test "ship fails on a cancelled check and passes skipped ones" {
  shippable
  export GH_CHECKS="pending cancel"
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 1 ]
  has "cancel	test"
  lacks "checks="
  rm "$CALLS"
  export GH_CHECKS=skipping
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 0 ]
  has "checks=pass"
}

@test "ship asks again when gh fails to read the checks, and stops naming gh after three failures in a row" {
  shippable
  export GH_CHECKS="error error pending error error pass"
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 0 ]
  has "checks=pass"
  [ "$(calls 'pr checks')" -eq 6 ]
  rm "$CALLS"
  export GH_CHECKS=error
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 1 ]
  has "HTTP 502"
  has "gh could not read the checks"
  [ "$(calls 'pr checks')" -eq 3 ]
}

@test "ship stops naming gh when gh keeps failing to read the pull request's head" {
  shippable
  export GH_PR_JSON='not json'
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 1 ]
  has "gh could not read the checks"
  has "jq: parse error"
  lacks "still pending"
  [ "$(wc -l <"$BATS_TEST_TMPDIR/pr-views")" -eq 3 ]
}

@test "ship reads the checks only once the pull request shows the pushed commit" {
  shippable
  export GH_STALE_VIEWS=2
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 0 ]
  has "checks=pass"
  [ "$(calls 'pr checks')" -eq 1 ]
  [ "$(wc -l <"$BATS_TEST_TMPDIR/pr-views")" -eq 3 ]
}

@test "ship reads the pull request's head from gh's answer when gh also writes a hint to stderr" {
  shippable
  export GH_HINT=1 GH_CHECKS="pending fail"
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 1 ]
  has "fail	test"
  [ "$(calls 'pr checks')" -eq 2 ]
  rm "$CALLS"
  export GH_CHECKS=pass
  run rflow ship --title x --body-file "$BODY"
  [ "$status" -eq 0 ]
  has "checks=pass"
}

@test "ship skips a fork's pull request whose head shares the branch name" {
  shippable
  export GH_OPEN_PRS_JSON='[{"url":"https://github.com/o/r/pull/7","isCrossRepository":true},{"url":"https://github.com/o/r/pull/8","isCrossRepository":false}]'
  run rflow ship
  [ "$status" -eq 0 ]
  has "pr=https://github.com/o/r/pull/8"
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
  has "feat/x has commits that neither main nor a merged pull request holds; kept its worktree and branch"
  has "rflow ship"
  [ -d "$wt" ]
  git -C "$wt" push -q -u origin feat/x
  commit "$wt" w2.txt
  run rflow close feat/x
  [ "$status" -eq 1 ]
  has "neither main, origin/feat/x nor a merged pull request holds"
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

@test "close keeps a fork's merged pull request from counting as the branch's" {
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  tip=$(git -C "$wt" rev-parse HEAD)
  export GH_MERGED_PRS_JSON="[{\"headRefOid\":\"$tip\",\"isCrossRepository\":true}]"
  run rflow close feat/x
  [ "$status" -eq 1 ]
  has "kept its worktree and branch"
  branch_exists feat/x
}

@test "close keeps a branch with unshipped commits when a path in the main checkout shares its name" {
  wt=$(open_wt feat x)
  commit "$wt" w.txt
  mkdir -p "$MAIN/feat/x"
  run rflow close feat/x
  [ "$status" -eq 1 ]
  [ -d "$wt" ]
  branch_exists feat/x
}

@test "close removes a branch with no commits" {
  wt=$(open_wt docs x)
  run --separate-stderr rflow close docs/x
  [ "$status" -eq 0 ]
  [ "$output" = "worktree=$wt
removed=docs/x" ]
  [ "$stderr" = "rflow: removed $wt and branch docs/x" ]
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
  has "neither main nor a merged pull request holds"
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
  has "neither main, feat/other nor a merged pull request holds"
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

@test "close fails naming git when it cannot count the commits, as from a worktree on an unborn branch" {
  open_wt feat x >/dev/null
  wt=$(open_wt feat y)
  git -C "$wt" checkout -q --orphan unborn
  cd "$wt"
  run rflow close feat/x
  [ "$status" -eq 1 ]
  has "could not count the commits of feat/x"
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

@test "graph prints the open count, then each open child's number, open blockers, assignees, labels and title in sub-issue order across pages" {
  GH_API_JSON="[$(child 31 open 0 0 session:hitl),$(child 25 open 2 2 bug session:afk),$(child 23 closed 1 0)]
[$(child 28 open 1 0)]"
  export GH_API_JSON GH_BLOCKERS_25='[{"number":31,"state":"open"},{"number":19,"state":"closed"}]
[{"number":40,"state":"open"}]' GH_BLOCKERS_28='[{"number":25,"state":"open"}]'
  run rflow graph 22
  [ "$status" -eq 0 ]
  [ "$output" = "open=3
31			session:hitl	Ticket 31
25	31,40	u0,u1	bug,session:afk	Ticket 25
28	25			Ticket 28" ]
  grep -qF -- "--paginate repos/{owner}/{repo}/issues/22/sub_issues?per_page=100" "$CALLS"
  [ "$(grep -c "dependencies/blocked_by" "$CALLS")" -eq 2 ]
  grep -qF -- "--paginate repos/{owner}/{repo}/issues/25/dependencies/blocked_by?per_page=100" "$CALLS"
}

@test "graph prints a title's backslash as it is" {
  export GH_API_JSON='[{"number":31,"state":"open","title":"Fix C:\\temp","assignees":[],"labels":[]}]'
  run rflow graph 22
  [ "$status" -eq 0 ]
  [ "$output" = "open=1
31				Fix C:\temp" ]
}

@test "graph counts a child without a dependencies summary as unblocked, reading no blockers" {
  export GH_API_JSON='[{"number":31,"state":"open","title":"Ticket 31","assignees":[],"labels":[]}]'
  run rflow graph 22
  [ "$status" -eq 0 ]
  [ "$output" = "open=1
31				Ticket 31" ]
  run ! grep -q "dependencies/blocked_by" "$CALLS"
}

@test "graph prints open=0 and no lines for a parent with no open children" {
  for json in "[$(child 23 closed 0 0)]" "[]"; do
    export GH_API_JSON=$json
    run rflow graph 22
    [ "$status" -eq 0 ]
    [ "$output" = "open=0" ]
  done
}

@test "graph prints nothing when a sub-issue or blocker read fails, so a failed call never reads as a finished parent" {
  export GH_API_JSON='not json'
  run rflow graph 22
  [ "$status" -ne 0 ]
  lacks "open="
  GH_API_JSON="[$(child 24 open 1 0)]"
  export GH_API_JSON GH_BLOCKERS_24='not json'
  run rflow graph 22
  [ "$status" -ne 0 ]
  lacks "open="
  has "could not list"
}

@test "graph and claim take only an issue number" {
  for command in graph claim; do
    run rflow "$command" '#22'
    [ "$status" -eq 1 ]
    has "$command takes an issue number, not '#22'"
  done
  [ ! -e "$CALLS" ]
}

@test "claim assigns an unassigned issue to the gh user, reading it again, and prints its number" {
  export GH_ISSUE_JSON='{"assignees":[]}' GH_EDITED_ISSUE_JSON='{"assignees":[{"login":"me"}]}'
  run rflow claim 12
  [ "$status" -eq 0 ]
  [ "$output" = "claimed=12" ]
  grep -qx "issue edit 12 --add-assignee @me" "$CALLS"
}

@test "claim again on an issue the gh user holds succeeds without assigning it again" {
  export GH_ISSUE_JSON='{"assignees":[{"login":"me"}]}'
  run rflow claim 12
  [ "$status" -eq 0 ]
  [ "$output" = "claimed=12" ]
  [ "$(calls "issue edit")" -eq 0 ]
}

@test "claim refuses an issue another login holds, naming it, and leaves it alone" {
  for json in '{"assignees":[{"login":"sam"}]}' '{"assignees":[{"login":"sam"},{"login":"me"}]}'; do
    export GH_ISSUE_JSON=$json
    run rflow claim 12
    [ "$status" -eq 1 ]
    has "issue #12 is assigned to sam"
    lacks "claimed="
  done
  [ "$(calls "issue edit")" -eq 0 ]
}

@test "claim withdraws and refuses when another login assigned the issue at the same time" {
  export GH_ISSUE_JSON='{"assignees":[]}' GH_EDITED_ISSUE_JSON='{"assignees":[{"login":"sam"},{"login":"me"}]}'
  run rflow claim 12
  [ "$status" -eq 1 ]
  has "issue #12 is assigned to sam,me"
  lacks "claimed="
  grep -qx "issue edit 12 --remove-assignee @me" "$CALLS"
}

@test "claim fails naming gh when it cannot read the gh user or assign the issue" {
  export GH_USER_JSON='not json'
  run rflow claim 12
  [ "$status" -eq 1 ]
  has "could not read the gh user"
  unset GH_USER_JSON
  export GH_ISSUE_JSON='{"assignees":[]}' GH_EDIT_FAILS=1
  run rflow claim 12
  [ "$status" -eq 1 ]
  has "could not assign issue #12"
  lacks "claimed="
}

# A worktree on feat/x, entered, and a developer branch feat/y from it with one commit adding y.txt.
mergeable() {
  WT=$(open_wt feat x)
  DEV=$(open_wt --base feat/x feat y)
  commit "$DEV" y.txt
  cd "$WT"
}

@test "merge commits the branch with --no-ff and each trailer, which status reads as refs" {
  mergeable
  run --separate-stderr rflow merge feat/y --trailer 'Ticket: #12' --trailer 'Spec: #3'
  [ "$status" -eq 0 ]
  [ "$output" = "commit=$(git rev-parse HEAD)" ]
  [ "$(git log -1 --format=%P | wc -w | tr -d ' ')" -eq 2 ]
  [ "$(git log -1 --format='%(trailers:key=Ticket,key=Spec,valueonly)' | sed '/^$/d')" = "#12
#3" ]
  run rflow status
  has "ref=#12"
  has "ref=#3"
}

@test "merge prints each conflicted path and fails, then commits once the conflicts are settled and it runs again" {
  mergeable
  echo other >y.txt && git add y.txt && git commit -qm other
  run --separate-stderr rflow merge feat/y --trailer 'Ticket: #12'
  [ "$status" -eq 1 ]
  [ "$output" = "conflict=y.txt" ]
  [[ $stderr == *"settle each conflict= path, git add it, then run the same rflow merge again"* ]]
  git rev-parse --quiet --verify MERGE_HEAD
  run rflow merge feat/y --trailer 'Ticket: #12'
  [ "$status" -eq 1 ]
  has "conflict=y.txt"
  echo settled >y.txt && git add y.txt
  run --separate-stderr rflow merge feat/y --trailer 'Ticket: #12'
  [ "$status" -eq 0 ]
  [ "$output" = "commit=$(git rev-parse HEAD)" ]
  run git log -1 --format=%B
  has "Ticket: #12"
  lacks "Conflicts"
}

@test "merge prints a conflicted non-ASCII path unquoted" {
  mergeable
  commit "$DEV" é.txt
  echo other >é.txt && git add é.txt && git commit -qm other
  run --separate-stderr rflow merge feat/y
  [ "$status" -eq 1 ]
  [ "$output" = "conflict=é.txt" ]
}

@test "merge fails naming git when it cannot start the merge or commit it" {
  mergeable
  git -C "$MAIN" branch feat/u "$(echo u | git commit-tree "$(git mktree </dev/null)")"
  run rflow merge feat/u
  [ "$status" -eq 1 ]
  has "git could not start merging feat/u"
  hook=$(git rev-parse --git-path hooks)/pre-commit
  printf '#!/bin/sh\nexit 1\n' >"$hook" && chmod +x "$hook"
  run rflow merge feat/y
  [ "$status" -eq 1 ]
  has "could not commit the merge of feat/y"
}

@test "merge run again once the branch is in HEAD prints HEAD and makes no second commit" {
  mergeable
  rflow merge feat/y --trailer 'Ticket: #12' >/dev/null
  head=$(git rev-parse HEAD)
  run rflow merge feat/y --trailer 'Ticket: #12'
  [ "$status" -eq 0 ]
  [ "$output" = "commit=$head" ]
  [ "$(git rev-parse HEAD)" = "$head" ]
}

@test "merge refuses uncommitted changes before merging, and a merge of another branch in progress" {
  mergeable
  echo wip >wip.txt
  run rflow merge feat/y
  [ "$status" -eq 1 ]
  has "uncommitted changes"
  run ! git rev-parse --quiet --verify MERGE_HEAD
  rm wip.txt
  commit "$DEV" z.txt
  git merge -q --no-ff --no-commit feat/y
  git -C "$MAIN" branch feat/z feat/y~1
  run rflow merge feat/z
  [ "$status" -eq 1 ]
  has "is merging another commit"
}

@test "merge refuses a bad branch name or trailer before touching git, and runs only in an rflow worktree" {
  mergeable
  for branch in -x 'a b' 'x;y'; do
    run rflow merge "$branch"
    [ "$status" -eq 1 ]
    has "merge takes a branch name"
  done
  for trailer in 'Ticket #12' 'Ticket:#12' $'Ticket: #12\nSpec: #3'; do
    run rflow merge feat/y --trailer "$trailer"
    [ "$status" -eq 1 ]
    has "a trailer reads as"
  done
  run rflow merge feat/nope
  [ "$status" -eq 1 ]
  has "branch feat/nope does not exist"
  cd "$MAIN"
  run rflow merge feat/y
  [ "$status" -eq 1 ]
  has "is not an rflow worktree"
  [ "$(git -C "$WT" rev-list --count main..feat/x)" -eq 0 ]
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

@test "resolve run again after a failed close posts no second comment" {
  echo "Decided: yes." >"$BATS_TEST_TMPDIR/note.md"
  export GH_ISSUE_JSON='{"number":12,"state":"OPEN","comments":[{"body":"Other."},{"body":"Decided: yes.\n"}]}'
  run rflow resolve 12 "$BATS_TEST_TMPDIR/note.md"
  [ "$status" -eq 0 ]
  [ "$(cat "$CALLS")" = "issue close 12 --reason completed" ]
  rm "$CALLS"
  printf 'Decided: yes. \t\n' >"$BATS_TEST_TMPDIR/note.md" # trailing whitespace, which GitHub may trim
  run rflow resolve 12 "$BATS_TEST_TMPDIR/note.md"
  [ "$status" -eq 0 ]
  [ "$(cat "$CALLS")" = "issue close 12 --reason completed" ]
}

@test "resolve fails naming the issue when gh cannot read it" {
  echo "Decided: yes." >"$BATS_TEST_TMPDIR/note.md"
  export GH_ISSUE_JSON='not json'
  run rflow resolve 12 "$BATS_TEST_TMPDIR/note.md"
  [ "$status" -eq 1 ]
  has "could not read issue 12"
  lacks "already closed"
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

# batch_report <labels json>: issue 12 resolved with a note under parent 30 that carries the labels,
# with batch.md as the parent's body and issue 30 open with no comments.
batch_report() {
  echo "Became #40." >"$BATS_TEST_TMPDIR/note.md"
  echo "Closed with #12." >"$BATS_TEST_TMPDIR/batch.md"
  export GH_PARENT_JSON="{\"number\":30,\"labels\":$1}" GH_ISSUE_30='{"number":30,"state":"OPEN","comments":[]}'
}
resolve_batch() { rflow resolve "$@" --parent-label type:batch --parent-body-file "$BATS_TEST_TMPDIR/batch.md" 12 "$BATS_TEST_TMPDIR/note.md"; }
calls_without_jq() { sed 's/ --jq .*//' "$CALLS"; } # the calls, leaving out each jq filter's text

@test "resolve --parent-label closes the parent with its body when the issue was its last open sub-issue, matching the label ignoring case" {
  batch_report '[{"name":"Type:Batch"}]'
  GH_API_JSON="[$(child 12 open 0 0),$(child 14 closed 0 0)]" # 12 still listed open just after its close
  export GH_API_JSON
  run resolve_batch --not-planned
  [ "$status" -eq 0 ]
  [ "$output" = "parent=30
parent_closed=yes" ]
  [ "$(calls_without_jq)" = "api repos/{owner}/{repo}/issues/12/parent
api --paginate repos/{owner}/{repo}/issues/30/sub_issues?per_page=100
issue comment 12 --body-file $BATS_TEST_TMPDIR/note.md
issue close 12 --reason not planned
api --paginate repos/{owner}/{repo}/issues/30/sub_issues?per_page=100
issue comment 30 --body-file $BATS_TEST_TMPDIR/batch.md
issue close 30 --reason completed" ]
}

@test "resolve --parent-label leaves the parent open while its other sub-issues are open" {
  batch_report '[{"name":"report:bug"},{"name":"type:batch"}]'
  GH_API_JSON="[$(child 12 open 0 0),$(child 13 closed 0 0)]
[$(child 15 open 0 0)]"
  export GH_API_JSON
  run resolve_batch
  [ "$status" -eq 0 ]
  [ "$output" = "parent=30
parent_closed=no" ]
  [ "$(calls_without_jq | tail -n 1)" = "api --paginate repos/{owner}/{repo}/issues/30/sub_issues?per_page=100" ]
  run ! grep -q '^issue [a-z]* 30 ' "$CALLS"
}

@test "resolve --parent-label counts a parent already closed as closed, posting nothing on it" {
  batch_report '[{"name":"type:batch"}]'
  GH_API_JSON="[$(child 12 closed 0 0)]"
  export GH_API_JSON GH_ISSUE_30='{"number":30,"state":"CLOSED","comments":[]}'
  run resolve_batch
  [ "$status" -eq 0 ]
  [ "$output" = "parent=30
parent_closed=yes" ]
  [ "$(calls_without_jq | tail -n 1)" = "api --paginate repos/{owner}/{repo}/issues/30/sub_issues?per_page=100" ]
  run ! grep -q '^issue [a-z]* 30 ' "$CALLS"
}

@test "resolve --parent-label run again on an issue already closed skips its comment and close and still closes the parent" {
  batch_report '[{"name":"type:batch"}]'
  GH_API_JSON="[$(child 12 closed 0 0),$(child 13 closed 0 0)]"
  export GH_API_JSON GH_ISSUE_JSON='{"number":12,"state":"CLOSED","comments":[{"body":"Became #40."}]}'
  run resolve_batch
  [ "$status" -eq 0 ]
  [ "$output" = "parent=30
parent_closed=yes" ]
  [ "$(calls_without_jq)" = "api repos/{owner}/{repo}/issues/12/parent
api --paginate repos/{owner}/{repo}/issues/30/sub_issues?per_page=100
api --paginate repos/{owner}/{repo}/issues/30/sub_issues?per_page=100
issue comment 30 --body-file $BATS_TEST_TMPDIR/batch.md
issue close 30 --reason completed" ]
}

@test "resolve --parent-label run again after a failed parent close posts no second parent comment" {
  batch_report '[{"name":"type:batch"}]'
  GH_API_JSON="[$(child 12 closed 0 0)]"
  export GH_API_JSON GH_ISSUE_JSON='{"number":12,"state":"CLOSED"}' \
    GH_ISSUE_30='{"number":30,"state":"OPEN","comments":[{"body":"Closed with #12.\n"}]}'
  run resolve_batch
  [ "$status" -eq 0 ]
  [ "$(tail -n 1 "$CALLS")" = "issue close 30 --reason completed" ]
  run ! grep -q '^issue comment' "$CALLS"
}

@test "resolve --parent-label prints nothing for an issue with no parent, which GitHub answers with HTTP 404" {
  batch_report '[]'
  unset GH_PARENT_JSON
  run resolve_batch
  [ "$status" -eq 0 ]
  [ "$output" = "" ]
  [ "$(tail -n 1 "$CALLS")" = "issue close 12 --reason completed" ]
  run ! grep -q sub_issues "$CALLS"
}

@test "resolve --parent-label prints nothing and reads no sub-issues when the parent lacks the label" {
  batch_report '[{"name":"type:map"}]'
  GH_API_JSON="[$(child 13 open 0 0)]"
  export GH_API_JSON
  run resolve_batch
  [ "$status" -eq 0 ]
  [ "$output" = "" ]
  [ "$(tail -n 1 "$CALLS")" = "issue close 12 --reason completed" ]
  run ! grep -q sub_issues "$CALLS"
}

@test "resolve --parent-label fails before commenting when the parent read fails for a reason other than no parent" {
  batch_report '[]'
  export GH_PARENT_JSON='not json'
  run resolve_batch
  [ "$status" -eq 1 ]
  has "could not read the parent of issue #12"
  run ! grep -q '^issue' "$CALLS"
}

@test "resolve --parent-label fails before commenting when the sub-issue read fails" {
  batch_report '[{"name":"type:batch"}]'
  export GH_API_JSON='not json'
  run resolve_batch
  [ "$status" -eq 1 ]
  has "could not list repos/{owner}/{repo}/issues/30/sub_issues"
  lacks "parent="
  run ! grep -q '^issue' "$CALLS"
}

@test "resolve refuses a missing or empty parent body file before calling gh" {
  echo "Became #40." >"$BATS_TEST_TMPDIR/note.md"
  : >"$BATS_TEST_TMPDIR/batch.md"
  run rflow resolve --parent-label type:batch --parent-body-file "$BATS_TEST_TMPDIR/batch.md" 12 "$BATS_TEST_TMPDIR/note.md"
  [ "$status" -eq 1 ]
  has "batch.md is missing or empty"
  [ ! -e "$CALLS" ]
}

@test "release posts the file as a comment, then removes the gh user's assignment, and prints the issue" {
  echo "Waits on the API key." >"$BATS_TEST_TMPDIR/wait.md"
  run rflow release 12 "$BATS_TEST_TMPDIR/wait.md"
  [ "$status" -eq 0 ]
  [ "$output" = "released=12" ]
  [ "$(cat "$CALLS")" = "issue comment 12 --body-file $BATS_TEST_TMPDIR/wait.md
issue edit 12 --remove-assignee @me" ]
}

@test "release run again after a failed unassignment posts no second comment" {
  echo "Waits on the API key." >"$BATS_TEST_TMPDIR/wait.md"
  export GH_ISSUE_JSON='{"number":12,"state":"OPEN","comments":[{"body":"Waits on the API key."}]}'
  run rflow release 12 "$BATS_TEST_TMPDIR/wait.md"
  [ "$status" -eq 0 ]
  [ "$(cat "$CALLS")" = "issue edit 12 --remove-assignee @me" ]
}

@test "release refuses a closed issue, a missing file or a value that is not an issue number before writing" {
  echo "Waits on the API key." >"$BATS_TEST_TMPDIR/wait.md"
  run rflow release '#12' "$BATS_TEST_TMPDIR/wait.md"
  [ "$status" -eq 1 ]
  has "release takes an issue number, not '#12'"
  run rflow release 12 "$BATS_TEST_TMPDIR/none.md"
  [ "$status" -eq 1 ]
  has "none.md is missing or empty"
  export GH_ISSUE_JSON='{"number":12,"state":"CLOSED"}'
  run rflow release 12 "$BATS_TEST_TMPDIR/wait.md"
  [ "$status" -eq 1 ]
  has "issue #12 is closed"
  [ ! -e "$CALLS" ]
}

@test "release fails naming the issue when gh cannot unassign it" {
  echo "Waits on the API key." >"$BATS_TEST_TMPDIR/wait.md"
  export GH_EDIT_FAILS=1
  run rflow release 12 "$BATS_TEST_TMPDIR/wait.md"
  [ "$status" -eq 1 ]
  has "could not unassign issue #12"
  lacks "released="
}

@test "labels creates only the named labels the repo lacks" {
  export GH_LABELS_JSON='[{"name":"Bug","color":"ff0000"},{"name":"wayfinder:map"},{"name":"question"}]'
  run rflow labels bug wayfinder:map wayfinder:task 'needs triage'
  [ "$status" -eq 0 ]
  [ "$output" = "created=wayfinder:task
created=needs triage" ]
  [ "$(grep '^label create' "$CALLS")" = "label create -- wayfinder:task
label create -- needs triage" ]
  grep -qF "api --paginate repos/{owner}/{repo}/labels?per_page=100" "$CALLS"
}

@test "labels creates a name given twice in different cases once" {
  run rflow labels Bug bug
  [ "$status" -eq 0 ]
  [ "$output" = "created=Bug" ]
  [ "$(calls 'label create')" -eq 1 ]
}

@test "labels fails naming what to do next when gh cannot create a label" {
  mkdir "$BATS_TEST_TMPDIR/no-create"
  # shellcheck disable=SC2016 # the stub expands $1, $2 and $@ when it runs
  printf '#!/usr/bin/env bash\n[ "$1 $2" != "label create" ] || { echo "HTTP 403: Resource not accessible" >&2; exit 1; }\nexec "%s" "$@"\n' \
    "$BATS_TEST_TMPDIR/bin/gh" >"$BATS_TEST_TMPDIR/no-create/gh"
  chmod +x "$BATS_TEST_TMPDIR/no-create/gh"
  PATH=$BATS_TEST_TMPDIR/no-create:$PATH run rflow labels bug
  [ "$status" -eq 1 ]
  has "HTTP 403: Resource not accessible"
  has "rflow: could not create label bug; check gh auth status"
  has "run rflow labels again"
  lacks "created="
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

@test "ticket run again reuses the open issue whose title holds a backslash" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  export GH_OPEN_ISSUES_JSON='[{"number":17,"id":1700,"title":"Escape a\\b"}]'
  run rflow ticket --title 'Escape a\b' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 0 ]
  [ "$output" = "issue=17" ]
  run ! grep -qF -- "--method POST repos/{owner}/{repo}/issues -f" "$CALLS"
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

@test "ticket --repo opens and labels the issue in that repository" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  run rflow ticket --repo o/other --label report:bug --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 0 ]
  [ "$output" = "issue=21" ]
  grep -qF "repos/o/other/issues?state=open&per_page=100" "$CALLS"
  grep -qF -- "--method POST repos/o/other/issues -f title=Add login" "$CALLS"
  grep -qF -- "--method POST repos/o/other/issues/21/labels -f labels[]=report:bug" "$CALLS"
  run ! grep -qF "{owner}" "$CALLS"
}

@test "ticket --repo makes the issue a sub-issue of a parent in that repository" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  run rflow ticket --repo o/other --parent 22 --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 0 ]
  [ "$output" = "issue=21" ]
  grep -qF "repos/o/other/issues/22/sub_issues?per_page=100" "$CALLS"
  grep -qF -- "--method POST repos/o/other/issues/22/sub_issues -F sub_issue_id=2100" "$CALLS"
  run ! grep -qF "{owner}" "$CALLS"
}

@test "ticket --repo keeps the issue and names each label that repository refused" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  export GH_LABELS_FAIL=1
  run --separate-stderr rflow ticket --repo o/other --label report:request --label session:hitl --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 0 ]
  [ "$output" = $'issue=21\nunlabelled=report:request\nunlabelled=session:hitl' ]
  [[ $stderr == *"could not add report:request, session:hitl to issue #21 in o/other"* ]]
}

@test "ticket fails when labelling fails in the current repository" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  export GH_LABELS_FAIL=1
  run rflow ticket --label report:bug --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 1 ]
  has "opened issue #21, but could not label it"
}

@test "ticket refuses --repo beside a blocker, and a repo that is not owner/name, before calling gh" {
  echo "What to build." >"$BATS_TEST_TMPDIR/body.md"
  run rflow ticket --blocked-by 19 --repo o/other --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 1 ]
  has "--repo takes no --blocked-by"
  run rflow ticket --repo o/other --blocked-by 19 --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 1 ]
  has "--repo takes no --blocked-by"
  run rflow ticket --repo 'o/other/x' --title 'Add login' --body-file "$BATS_TEST_TMPDIR/body.md"
  [ "$status" -eq 1 ]
  has "--repo takes owner/name, not 'o/other/x'"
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
  [ "$(jq -c .permissions.allow "$TEMPLATE")" = '["WebSearch","WebFetch","Bash(gh issue view *)"]' ]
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
