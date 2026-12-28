# nanorca — Apple 芯片 Mac 上的 AI 编程工作台

**nanorca** 把 **Codex、Cursor 和 DeepSeek Harness（DSH）** 放在同一个 Mac 应用里。你可以在主会话讨论方案，把独立任务交给后台 Worker，也可以配对 Linux 服务器，在 Mac 上继续处理远程项目。nanorca 是基于 [Orca](https://github.com/stablyai/orca) 独立维护的开源分支，安装后显示为 **Orca Slim**。

[English](../../README.md) · [官网下载](https://noir-hedgehog.github.io/nanorca/#start) · [交互演示](https://noir-hedgehog.github.io/nanorca/#demo) · [构建命令与使用示例](nanorca-guide.md)

## 应该下载哪个版本？

| 用途                                   | 下载或构建                                                                                                                       | 使用条件                            |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| 在 Mac 上使用多个编程智能体            | [nanorca 1.4.309 Preview 1](https://github.com/noir-hedgehog/orca-fork/releases/tag/nanorca-v1.4.309-preview.1)                    | Apple 芯片，macOS 13.4 或更高版本   |
| 把 Chrome 网页、选区或截图发到已有会话 | [nanorca Browser 0.1.0](https://github.com/noir-hedgehog/orca-fork/releases/tag/browser-v0.1.0)                                    | 先安装 Mac 应用，再手动加载扩展     |
| 在 Linux 主机运行服务端                | [Linux 源码构建指南](https://github.com/noir-hedgehog/nanorca/blob/3c5009fe906cb3592efc156e1fc055ec3bb2d685/docs/slim-server.md) | 在服务器构建，完成配对后从 Mac 访问 |

**首次安装请选 Mac 预览版。** GitHub 标为 Latest 的包可能是浏览器插件。Mac 预览版仅临时签名，未经 Apple 公证，macOS 可能阻止打开。请保留系统安全设置，必要时按 [Mac 构建指南](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/docs/slim-mac.md) 在本机编译。

## 工作中怎么用？

- **查测试失败原因，同时继续讨论方案。** 指定一个失败用例，让 Worker 只读检查相关代码，交回失败位置和复现步骤。主会话继续讨论修复范围。[任务说明示例](nanorca-guide.md#background-review)
- **把网页需求交给正在写代码的 Bot。** 在 Chrome 选中一段验收条件，打开扩展，选择本机 Bot 和目标会话，让它对照现有测试找遗漏。[扩展使用步骤](nanorca-guide.md#chrome-selection)
- **隔天接着做。** 把讨论结论、需求链接和相关本机文件固定到 Bot 主页，下次从这些入口回到上下文。[文件与链接固定功能源码](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/src/renderer/src/components/bots/pins/BotHomePins.tsx)

## 常见问题

### 如何在 Mac 上同时使用 Codex、Cursor 和 DeepSeek Harness？

分别安装、登录需要的命令行工具，再为不同会话选择智能体。nanorca 不附带模型额度。Mac 预览版还保留了 [Antigravity 适配](https://github.com/noir-hedgehog/nanorca/blob/nanorca-v1.4.309-preview.1/src/main/acp/launch/acp-launch-registry.slim.ts)。Linux 精简服务端提供 Codex、Cursor 和 DSH。

### 浏览器插件会读取所有网页吗？

插件只在你操作当前页时获取临时访问权限。发送前可以检查预览和目标会话。另行勾选临时操作后，Bot 最多可在 5 分钟内读取该页和翻页，每次点击都要确认。本机 Bot 仍可能将资料交给配置的模型服务处理。[截图保存和权限说明](https://github.com/noir-hedgehog/nanorca/blob/browser-v0.1.0/README.md)

### nanorca 可以和原版 Orca 共存吗？

可以。Orca Slim 有独立的应用标识和数据目录，原版会话不会自动迁入。两个应用可能共用命令行账号和项目文件，建议避免同时改写同一份代码。

### 发布包对应哪个分支？

请用 [Mac 发布标签](https://github.com/noir-hedgehog/nanorca/tree/nanorca-v1.4.309-preview.1) 或 [浏览器插件标签](https://github.com/noir-hedgehog/nanorca/tree/browser-v0.1.0) 查看对应源码。主分支用于 nanorca 开发。原版安装包保留在 [orca-fork](https://github.com/noir-hedgehog/orca-fork/releases)，该仓库继续用于向 [Orca](https://github.com/stablyai/orca) 提交改动。上游工作流保留在 [.github/upstream-workflows](../../.github/upstream-workflows)，不会在这里自动执行定时任务或发布。

[MIT 许可](../../LICENSE) · [保留的上游中文说明](https://github.com/noir-hedgehog/nanorca/blob/88cbdfc64b2b8991fffe600baeb66b313161a539/docs/readme/README.zh-CN.md)
