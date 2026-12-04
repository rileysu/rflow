#!/usr/bin/env bash
# Builds the review eval's workspace in <dir>, writing nothing outside it:
#   origin.git                             bare remote, standing in for GitHub
#   tally/                                 main checkout on main, from main/*.patch
#   .worktrees/tally-feat-budget-report/   rflow worktree on feat/budget-report, from branch/*.patch
#   bin/gh                                 fake gh, serving issues/ and logging to gh/calls.log
# The commits keep the patches' authors and dates, so every build has the same commit ids.
# To change the fixture, build it, commit in the checkout, then export the commits again with
# git format-patch --no-signature --zero-commit (--root main for main/, main.. for branch/).
set -euo pipefail

[ $# -eq 1 ] || { echo "usage: build.sh <dir>" >&2; exit 2; }
fixture=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1"
ws=$(cd "$1" && pwd -P)
branch=feat/budget-report
worktree=$ws/.worktrees/tally-${branch//\//-}

# The user's git config, such as commit signing or hooks, must not change the commits.
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_COMMITTER_NAME='Tally Dev' GIT_COMMITTER_EMAIL=dev@tally.test

git init -q --bare -b main "$ws/origin.git"
git init -q -b main "$ws/tally"
cd "$ws/tally"
git config user.name 'Tally Dev'
git config user.email dev@tally.test
git am -q --committer-date-is-author-date "$fixture"/main/*.patch
git remote add origin "$ws/origin.git"
git push -q -u origin main
git remote set-head origin main >/dev/null

git worktree add -q -b "$branch" "$worktree"
cd "$worktree"
git am -q --committer-date-is-author-date "$fixture"/branch/*.patch
git push -q -u origin "$branch"

mkdir -p "$ws/bin" "$ws/gh"
cp "$fixture/gh" "$ws/bin/gh"
cp -R "$fixture/issues" "$ws/gh/issues"
: >"$ws/gh/calls.log"
