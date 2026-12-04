#!/usr/bin/env bash
# A case's scaffold_script must sit in its case directory, so this one runs the shared scaffold.
exec bash "$(dirname "$0")/../fixture/scaffold.sh"
