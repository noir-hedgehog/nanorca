#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")"
app="/Applications/Orca Slim.app/Contents/MacOS/Orca Slim"
if [ ! -x "$app" ]; then echo '请先安装 Orca Slim 到 /Applications。'; exit 1; fi
unset NODE_OPTIONS NODE_PATH
export ELECTRON_RUN_AS_NODE=1
exec "$app" "$PWD/setup.cjs" "$@"
