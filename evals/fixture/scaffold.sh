#!/usr/bin/env bash
# The eval cases' scaffold_script, which `claude plugin eval --scaffold` runs in each run's
# sandbox working directory with HOME set to the sandbox home. It builds the workspace there,
# then writes shell startup files into HOME that put the fake gh first on PATH, since the agent's
# shells start from them and a case can set no PATH of its own. A HOME that already holds one of
# those files is a real home rather than a sandbox, so the scaffold refuses it.
set -euo pipefail

startup=(.bash_profile .bashrc .profile .zshenv .zshrc)
for file in "${startup[@]}"; do
  if [ -e "$HOME/$file" ]; then
    echo "scaffold.sh: $HOME/$file exists, so HOME is not an eval sandbox; run build.sh <dir> instead" >&2
    exit 1
  fi
done

bash "$(dirname "$0")/build.sh" .
for file in "${startup[@]}"; do
  # shellcheck disable=SC2016 # $PATH expands when the shell starts, not here
  printf 'export PATH="%s/bin:$PATH"\n' "$(pwd -P)" >"$HOME/$file"
done
