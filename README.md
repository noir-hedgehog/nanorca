# nanorca — AI coding workspace for Apple silicon Macs

**nanorca** brings **Codex, Cursor and DeepSeek Harness (DSH)** into one Mac app. Keep a main chat open while a worker checks a change, pin the result to a Bot’s home page, or connect to a Linux workspace. This independent, open-source fork of [Orca](https://github.com/stablyai/orca) installs as **Orca Slim**.

[简体中文](docs/readme/README.zh-CN.md) · [Downloads](https://noir-hedgehog.github.io/nanorca/#start) · [Interactive demo](https://noir-hedgehog.github.io/nanorca/#demo) · [Setup and examples](docs/readme/nanorca-guide.md)

## Which download do I need?

| If you want to…                                           | Start here                                                                                                                            | Requirements                                       |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Run coding agents on a Mac                                | [nanorca 1.4.309 Preview 1](https://github.com/noir-hedgehog/orca-fork/releases/tag/nanorca-v1.4.309-preview.1)                         | Apple silicon, macOS 13.4 or later                 |
| Send a selection or screenshot from Chrome to a local Bot | [nanorca Browser 0.1.0](https://github.com/noir-hedgehog/orca-fork/releases/tag/browser-v0.1.0)                                         | The Mac app and a manually loaded Chrome extension |
| Work on a remote Linux host                               | [Slim server build guide](https://github.com/noir-hedgehog/nanorca/blob/3c5009fe906cb3592efc156e1fc055ec3bb2d685/docs/slim-server.md) | Build from source, then pair the Mac client        |

**Mac users:** choose the desktop preview even if GitHub marks the extension as **Latest**. The ZIP is ad hoc signed and has no Apple notarization. macOS may block it. Keep system security settings in place and use the [Mac source build guide](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/docs/slim-mac.md) if needed.

## What can I do with nanorca?

- **Investigate a failing test without losing the main conversation.** Give a worker the test name, a read-only scope and the evidence to return. Keep discussing the fix in the main chat. [Example brief](docs/readme/nanorca-guide.md#background-review)
- **Bring a web spec into a code review.** Select a paragraph in Chrome, pick a local Bot and an existing chat, then ask which tests cover the requirement. [Browser walkthrough](docs/readme/nanorca-guide.md#chrome-selection)
- **Resume work on a different day.** Pin a decision, its issue URL and a local file on the Bot’s home page. [Pin controls in the Mac release](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/src/renderer/src/components/bots/pins/BotHomePins.tsx)

## Frequently asked questions

### Can I use Codex, Cursor and DeepSeek Harness together?

Yes. Configure the tools you want and sign in to each provider. Select an agent for each conversation. nanorca does not include model credits. The Mac preview also includes an [Antigravity adapter](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/src/main/acp/launch/acp-launch-registry.slim.ts). The Slim Linux profile exposes Codex, Cursor and DSH.

### Does the Chrome extension give a Bot access to every tab?

No. You choose what to share and which local chat receives it. Optional page control lasts up to five minutes and requires approval for each click. A local Bot can still send shared content to its configured model provider. [Permissions and screenshot storage](docs/readme/nanorca-guide.md#chrome-selection)

### Can I keep my original Orca installation?

Yes. Orca Slim uses a separate application ID and data directory. Original chats are not automatically imported. Both apps can still use the same provider accounts and files. Avoid concurrent edits to the same checkout.

### Where is the source for the download?

Use the [Mac release tree](https://github.com/noir-hedgehog/nanorca/tree/nanorca-v1.4.309-preview.1) or the [browser extension tree](https://github.com/noir-hedgehog/nanorca/tree/browser-v0.1.0). The main branch tracks nanorca development. The original downloads remain on [orca-fork](https://github.com/noir-hedgehog/orca-fork/releases), the fork used for [Orca](https://github.com/stablyai/orca) contributions. Upstream workflows are archived in [.github/upstream-workflows](.github/upstream-workflows) so their schedules and releases do not run here.

[MIT license](LICENSE) · [Original Orca README at the fork baseline](https://github.com/noir-hedgehog/nanorca/blob/88cbdfc64b2b8991fffe600baeb66b313161a539/README.md)
