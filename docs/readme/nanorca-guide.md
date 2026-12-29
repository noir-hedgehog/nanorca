# nanorca setup and workflows

[English overview](../../README.md) · [中文说明](README.zh-CN.md) · [Download options](https://noir-hedgehog.github.io/nanorca/#start)

## Release files

The Mac desktop and Chrome extension have separate releases. The extension needs a working Mac app. The Linux server is an optional source build.

| Component                        | Release asset                                                                                                                   | Matching documentation                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Mac app                          | [nanorca-1.4.309-preview.1-macos-arm64.zip](https://github.com/noir-hedgehog/orca-fork/releases/tag/nanorca-v1.4.309-preview.1) | [Build and data directories](https://github.com/noir-hedgehog/nanorca/blob/main/docs/nanorca-mac.md)       |
| Chrome extension and native host | [nanorca-browser-0.2.0-mac.zip](https://github.com/noir-hedgehog/nanorca/releases/tag/browser-v0.2.0)                           | [Install, permissions and removal](https://github.com/noir-hedgehog/nanorca/blob/browser-v0.2.0/README.md) |

Download the ZIP and `SHA256SUMS` from **the same release** into a folder of their own. Both releases use the same checksum filename. In that folder run:

```sh
shasum -a 256 -c SHA256SUMS
```

Expect the name of the selected archive followed by `OK`. This checks the file against the published digest. The Mac preview has an ad hoc signature and no Apple notarization. If macOS blocks it, keep your security settings and build from source. Back up an existing nanorca profile and finish active tasks before replacing the app.

## Mac source build

Use an Apple silicon Mac, Node.js 24, pnpm 12.18.0, Xcode command line tools with Swift, and Rust with Cargo. Start in a directory without an existing `nanorca` checkout. These commands build the current main branch. The published preview has its own [source tag](https://github.com/noir-hedgehog/nanorca/tree/nanorca-v1.4.309-preview.1).

```sh
git clone --depth 1 --branch main https://github.com/noir-hedgehog/nanorca.git
cd nanorca
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build:nanorca:mac
```

The build verifies the local app signature. Install and sign in to the agent tools separately. DSH chat uses `dsh --profile acp`. The DSH web server is not required.

## Background review

To keep the main chat free during a test investigation, ask for one worker and give it a bounded question. For example, in a project with a failing form validation test:

> Start one worker. Review the signup form and its tests for whitespace-only input. Read files only. Return the test name, the validation rule it covers and one missing case. If the project has no matching test, say so.

> 开一个 Worker，只读检查注册表单和相关测试如何处理纯空格输入。返回测试名、覆盖的校验规则和一个遗漏场景。如果没有对应测试，直接说明。

While the worker investigates, use the main chat to decide how the form should behave. Check the cited test before accepting the result. The [worker guide generator](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/config/scripts/skills/bundle-generation/build-slim-skills.mjs#L45-L52) asks for the goal, scope, essential references and acceptance checks. A task brief guides the worker. Use tool permissions to enforce access restrictions.

## Chrome selection

Open the Chrome side panel to continue a local conversation. Ordinary messages include only what you type.

1. Start the desktop app from `/Applications`. Extract the browser ZIP, inspect the installer and run `./install.command` inside `nanorca-browser-0.2.0-mac`.
2. Open `chrome://extensions`. For an upgrade, reload nanorca Browser after installing the updated bridge. For a new installation, enable developer mode, choose **Load unpacked** and enter `~/Library/Application Support/nanorca Browser/extension`.
3. Pin the whale icon and click it. Search by Bot or conversation title. The panel remembers the last chat you chose. Click the header to switch.
4. To review a requirement, select a paragraph on a regular page, click **添加网页 → 选中文字** and check the preview. Ask “Which existing tests cover this requirement?” A busy chat queues your message.

**What leaves the page?** When you attach a page, the extension shares the preview, title and URL path. Check these for sensitive information. Screenshots stay under `~/.nanorca-browser/captures/` and the Bot receives a local file path. A Bot needs file access and image support to inspect a screenshot. Its configured model provider may process the content.

Optional control can read the page beyond the selected paragraph and scroll for up to five minutes. Each click requires confirmation. Switching tabs, reloading or choosing **停止协作** ends the grant. This version targets local chats only. See the [extension permissions](https://github.com/noir-hedgehog/nanorca/blob/browser-v0.2.0/extension/manifest.json) and [page controls](https://github.com/noir-hedgehog/nanorca/blob/browser-v0.2.0/extension/worker.js).

## Linux pairing

For a project that lives on Linux, build the [Linux server](https://github.com/noir-hedgehog/nanorca/blob/main/docs/nanorca-server.md) on the Linux host. Keep `out/orcad` and `out/runtimes` together. Configure the agent tools on that host and pair it with the Mac app using its authorized pairing code. The Mac ZIP contains no Linux deployment package. Pairing does not turn the browser extension into a remote Bot connector.
