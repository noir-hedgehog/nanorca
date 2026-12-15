# Slim Linux server

This fork offers a Node server profile for Linux. It keeps the runtime protocol, desktop pairing, Cloud, account authentication, signed webhooks, connectors, MCP, bot storage, workspaces, terminals, journals and the CLI. No desktop build is required.

## Building

Use the repository's pinned Node and pnpm versions, a C/C++ toolchain, Python and Cargo. On the build host run

```sh
pnpm install --frozen-lockfile --ignore-scripts
ORCA_BACKGROUND_LAUNCH=1 ORCA_SLIM_SERVER=1 pnpm build:orcad
```

Use the resulting `out/orcad` and its sibling `out/runtimes` together. Preserve the root MIT license, native asset licenses and the matching Node license when distributing. The slim artifact has its own file list and content version. A full desktop template or an upstream update may replace this layout. Install it as a separate release and retain the previous directory.

## Runtime scope

- Codex uses its app server. Cursor and DeepSeek Harness use their native ACP launch specifications. The structured runtime advertises exactly `codex`, `cursor` and `dsh`. Supply each executable and its own authorized account separately. On Linux the native DSH resolver also looks in `providers/bin` beside `orcad` for a real `dsh --profile acp` installation. Its interactive terminal UI requires a separate dsh-tui installation.
- The compiler selects slim ACP and managed CLI definitions, drops other structured adapters and limits the launch catalog. The build checks emitted modules and registration order. Inspect `out/slim-modules.json` for the actual module inventory. The repository lockfile still covers the full build and tests.
- The build omits the mobile web page, embedded browser and cookie importer, speech recognizer, computer-use sidecar, emulator RPC, native chat visuals and Claude setup and conversation-fork workers. Paired desktop access remains available.
- Only GitHub remains registered for hosted reviews. Google setup and polling, Linear sign-in refresh, Jira, GitLab and Bitbucket integration RPCs, desktop browser command forwarding, WSL hook relay and non-selected CLI hook installers are excluded. Existing links and credentials can still be decoded. Workspace Git operations and Cloud webhook delivery remain available.
- Terminal MCP keeps the Codex adapter and Cursor file synchronization. Native ACP tools retain their normal transport. Existing settings for other CLIs are left untouched.
- Historical record decoders, account-state compatibility, CLI help, terminal process recognition, usage monitoring and shared relay utilities still include references to other agents. A provider name in existing data or a command in a shell does not register an Orca provider. This profile does not restrict arbitrary shell access.
- Bot launch context keeps the configured name, SOUL and quoted memory. It omits the built-in tool tutorial, onboarding, workflow rules, assignment reminders and other chats' status recaps. Authenticated sender information, untrusted event fences, user-defined automations, tool definitions and permission checks remain in effect. Existing conversations can retain earlier prompts in provider-managed history. The build does not rewrite them.

## Verification

The packaging checks include loading the server under its pinned runtime, validating the three registrations, starting the watcher and workers, and checking that a synthetic Codex session is discovered while a disabled Claude session is ignored. Test a candidate with a fresh temporary HOME and ORCA_USER_DATA_PATH, no credentials, loopback binding, public access refused and pairing disabled. Check `agentSession.agents`, closed RPCs, signed-out status and PTY health before switching. Check active turns and queued deliveries before any restart. Preserve the original service arguments, authentication and profile location.
