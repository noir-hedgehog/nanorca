# nanorca setup and workflows

[English overview](../../README.md) · [中文说明](README.zh-CN.md) · [Download options](https://noir-hedgehog.github.io/nanorca/#start)

## Release files

The Mac desktop and Chrome extension have separate releases. The extension needs a working Mac app. The Linux server is an optional source build.

| Component                        | Release asset                                                                                                                 | Matching documentation                                                                                                  |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Mac app                          | [nanorca-1.4.309-preview.1-macos-arm64.zip](https://github.com/noir-hedgehog/orca-fork/releases/tag/nanorca-v1.4.309-preview.1) | [Build and data directories](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/docs/slim-mac.md) |
| Chrome extension and native host | [nanorca-browser-0.1.0-mac.zip](https://github.com/noir-hedgehog/orca-fork/releases/tag/browser-v0.1.0)                         | [Install, permissions and removal](https://github.com/noir-hedgehog/nanorca/blob/browser-v0.1.0/README.md)              |

Download the ZIP and `SHA256SUMS` from **the same release** into a folder of their own. Both releases use the same checksum filename. In that folder run:

```sh
shasum -a 256 -c SHA256SUMS
```

Expect the name of the selected archive followed by `OK`. This checks the file against the published digest. The Mac preview has an ad hoc signature and no Apple notarization. If macOS blocks it, keep your security settings and build from source. Back up an existing Slim profile and finish active tasks before replacing the app.

## Mac source build

Use an Apple silicon Mac, Node.js 24, pnpm 12.18.0, Xcode command line tools with Swift, and Rust with Cargo. Start in a directory without an existing `nanorca` checkout. The tag pins the preview even when the default branch changes.

```sh
git clone --depth 1 --branch nanorca-v1.4.309-preview.1 https://github.com/noir-hedgehog/nanorca.git
cd nanorca
pnpm install --frozen-lockfile --ignore-scripts
bash config/scripts/desktop-build/build-mac-slim.sh
codesign --verify --deep --strict "dist/slim/mac-arm64/Orca Slim.app"
```

The [build script](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/config/scripts/desktop-build/build-mac-slim.sh) creates `Orca Slim.app`. The app keeps its profile in `~/Library/Application Support/orca-slim`. Install and sign in to the agent tools separately. DSH chat uses `dsh --profile acp`. The DSH web server is not required.

## Background review

To keep the main chat free during a test investigation, ask for one worker and give it a bounded question. For example, in a project with a failing form validation test:

> Start one worker. Review the signup form and its tests for whitespace-only input. Read files only. Return the test name, the validation rule it covers and one missing case. If the project has no matching test, say so.

> 开一个 Worker，只读检查注册表单和相关测试如何处理纯空格输入。返回测试名、覆盖的校验规则和一个遗漏场景。如果没有对应测试，直接说明。

While the worker investigates, use the main chat to decide how the form should behave. Check the cited test before accepting the result. The [Slim worker guide generator](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/config/scripts/skills/bundle-generation/build-slim-skills.mjs#L45-L52) asks for the goal, scope, essential references and acceptance checks. A task brief guides the worker. Use tool permissions to enforce access restrictions.

## Chrome selection

To send a requirement from Chrome to an existing nanorca conversation:

1. Place the Mac app at `/Applications/Orca Slim.app` and start it. Extract the extension ZIP. Inspect and run `./install.command` from the extracted `nanorca-browser` folder.
2. Open `chrome://extensions`, enable developer mode and choose **Load unpacked**. Press **⌘⇧G** and enter `~/Library/Application Support/nanorca Browser/extension`.
3. Select one paragraph on an ordinary web page, click the whale icon and choose **选区** (selection). Confirm the excerpt, local Bot and chat. Leave temporary control off when sharing a paragraph.
4. Ask “Which existing test covers this requirement? Give me the file and test name.” Send once. A busy chat can queue the message. Acceptance confirms delivery to the chat, not completion of the review.

**What leaves the page?** The extension shares the preview, title and URL path. Check these for sensitive information. Screenshots stay under `~/.nanorca-browser/captures/` and the Bot receives a local file path. A Bot needs file access and image support to inspect a screenshot. Its configured model provider may process the content.

Optional control can read the page beyond the selected paragraph and scroll for up to five minutes. Each click requires confirmation. Switching tabs, reloading or choosing **停止协作** ends the grant. This version targets local chats only. See the [extension permissions](https://github.com/noir-hedgehog/nanorca/blob/browser-v0.1.0/extension/manifest.json) and [page controls](https://github.com/noir-hedgehog/nanorca/blob/browser-v0.1.0/extension/worker.js).

## Linux pairing

For a project that lives on Linux, build the [Slim server](https://github.com/noir-hedgehog/nanorca/blob/3c5009fe906cb3592efc156e1fc055ec3bb2d685/docs/slim-server.md) on the Linux host. Keep `out/orcad` and `out/runtimes` together. Configure the agent tools on that host and pair it with the Mac app using its authorized pairing code. The Mac ZIP contains no Linux deployment package. Pairing does not turn the browser extension into a remote Bot connector.
