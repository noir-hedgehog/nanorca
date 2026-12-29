# nanorca on Apple silicon

Use a dedicated, clean checkout on an arm64 Mac with the repository's Node and pnpm versions, Xcode command line tools (including Swift), Rust and Cargo. From the repository root run

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build:nanorca:mac
```

The script builds the native helpers and private CLI, bundles the desktop, checks the runtime dependencies and signs the local application ad hoc. It does not publish a release. The script verifies the signed bundle before exiting. For local use, copy the verified bundle into `/Applications` after checking for an existing installation. Redistribution requires an appropriate signing identity and notarization. Leave system security settings intact.

## Separate installation

- nanorca keeps its own application ID and local profile. Preserve both when upgrading. Leave the original profile, credentials, protocol registration and CLI installation alone. Use the private `Contents/Resources/bin/orca` explicitly for this installation.
- Sign in separately to Orca Cloud and pair a running server with its own authorized pairing code. Existing managed SSH connections still use the serving checks and tunnel. The client has no deployment template, automatic upgrade, repair or conversion path. Resolve version or integrity issues on the server before reconnecting.
- Native chat supports Codex, Cursor and DeepSeek Harness. Install the providers separately. Codex can also use the CLI bundled in ChatGPT for Mac. DSH chat uses `dsh --profile acp`, independently of the web server and the optional TUI. Vendor tools can use their normal host login and configuration. Use separate managed accounts where isolation is required.
- Permission prompts default to Ask. Avoid simultaneous changes to provider accounts, Git checkouts or running sessions from different clients. The application does not install shared agent hooks or synchronize a global MCP file at launch. Chat MCP, user instructions, memory and source attribution remain available. Explicitly dispatched work keeps its identity, completion protocol and task.
- The build omits optional worker entry points, plugin hosts, the remote deployment payload, computer automation and speech assets. Shared history readers, protocol types, UI translations and some provider account components remain for compatibility. They do not register other chat agents.
- For rollback, quit this application and remove its bundle. Keep the separate profile if its conversations are needed.
