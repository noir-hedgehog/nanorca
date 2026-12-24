#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
if [[ "$(uname -sm)" != "Darwin arm64" ]]; then
  echo "Run on an Apple silicon Mac using native arm64 tools." >&2
  exit 1
fi
export ORCA_BACKGROUND_LAUNCH=1 ORCA_SLIM_DESKTOP=1 ORCA_CLI_BUILD_COMPILER=tsrs
unset ORCA_BUILD_IDENTITY ORCA_POSTHOG_WRITE_KEY ORCA_DIAGNOSTICS_TOKEN_URL
pnpm run build:packages
pnpm run ensure:electron-runtime
for name in keyboard-layout process-footprint socket-owner notification-status; do
  pnpm run "build:$name-macos"
done
node config/scripts/native-build/build-orca-terminal-host.mjs
node config/scripts/native-build/build-orca-sidecar.mjs
node -e 'import("./config/scripts/native-build/build-journal-file-lock.mjs").then(m=>m.buildJournalFileLock(require("path").resolve("native/journal-file-lock/.build/arm64/journal-file-lock"),"arm64"))'
# Build the private CLI without installing the development dispatcher.
node config/scripts/cli-build/build-cli.mjs
node config/scripts/skills/bundle-generation/build-slim-skills.mjs
node config/scripts/cli-build/verify-cli-bin.mjs --fix-executable --fix-package-json
pnpm run build:electron-vite
pnpm exec electron-builder --config config/electron-builder.slim.cjs --mac dir --arm64 --publish never
codesign --verify --deep --strict "dist/slim/mac-arm64/Orca Slim.app"
