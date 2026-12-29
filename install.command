#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")"
. ./host/desktop.sh
app=$(find_desktop)
unset NODE_OPTIONS NODE_PATH
export ELECTRON_RUN_AS_NODE=1
exec "$app" "$PWD/setup.cjs" "$@"
