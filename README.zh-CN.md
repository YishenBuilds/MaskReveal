[English](README.md) | **简体中文**

<img src="docs/logo.png" width="96" alt="口罩背后图标">

# 口罩背后（MaskReveal）

**一张口罩照，三种 AI 想象，一键生成视频。**

一个 macOS 小应用：给它一张你戴口罩的照片，它调用你自己安装并登录的
[Codex CLI](https://github.com/openai/codex) 生成图片，想象口罩下面的三种表情，再在你的电脑上合成一段 32 秒的视频。

> 独立开源项目，不是 OpenAI 官方产品，与 OpenAI 无关联，也未获其认可。结果是 AI 模拟，不是任何人的真实样貌。

## 演示

![从揭晓到三选一](docs/demo-zh.gif)

![A 浅浅笑、B 没在笑、C 抿嘴笑](docs/abc-zh.jpg)

带声音的 32 秒完整示例：[横屏](assets/example/wide.mp4)、[竖屏](assets/example/tall.mp4)。

![带示例画面的工作台](docs/screenshot-zh.png)

*演示人物是虚构的，照片由 GPT 图像生成；演示里的三张表情图由 Google Flow 生成，用来展示合成效果，不是本应用经 Codex 生成的结果。*

## 亮点

- 三种表情：**A** 浅浅笑、**B** 没在笑、**C** 抿嘴笑（眼睛、脸颊、嘴角一起动）
- 32 秒带配乐 MP4，横屏 1920×1080 或竖屏 1080×1920；切换画幅不重新生图
- 任意一张可单独重做；新图失败时保留旧图
- 失败重试只补缺的；刷新页面可恢复上次任务
- 支持 1–5 张参考照；识别不到时手动点瞳孔
- 界面和视频字幕有中文、英文
- 不需要 API Key，不经过项目的服务器，不需要额外付费服务

## 安装

需要：一台 Mac、一个能在 Codex 里生图的 ChatGPT 账号、约 2 GB 空闲磁盘。不需要会编程，只要在**终端**里粘贴几行命令（按 `⌘ 空格`，输入“终端”，回车）。

1. 安装苹果命令行工具（会弹出窗口，点“安装”）：
   ```sh
   xcode-select --install
   ```
2. 安装 Homebrew（已装可跳过）：按 <https://brew.sh> 首页那一行命令执行，并照做它最后打印的 “Next steps”。
3. 下载并安装本应用：
   ```sh
   git clone https://github.com/YishenBuilds/MaskReveal.git
   cd MaskReveal
   scripts/install.sh
   ```
   脚本会检查你的 Mac；缺 Node.js、FFmpeg 或 Codex CLI 时先说明，你同意后用 Homebrew 安装；然后构建应用并放到 `~/Applications`（可用 `--dest 文件夹` 改位置）。不用 `sudo`，不改你的终端配置，可以重复运行。
4. 用你自己的账号登录 Codex（已登录可跳过）：
   ```sh
   codex login
   ```

以后更新：`cd MaskReveal && git pull && scripts/install.sh`。

### 如果 macOS 拦截

应用在你自己的电脑上编译、只做本机签名，**没有苹果公证**。如果你是下载 ZIP 而不是 `git clone`，双击 `Install.command` 时系统可能拒绝打开。请改在终端运行 `bash scripts/install.sh`，或在“系统设置 → 隐私与安全性”里点“仍要打开”。不要关闭系统的安全功能。

## 使用

1. 打开 `~/Applications` 里的应用。菜单栏出现图标，工作台依次优先用 Google Chrome、Microsoft Edge、Brave、Chromium 打开。一个都没装时用默认浏览器，请安装 Chrome：Safari 合成的视频会丢失柔化边缘。
2. 确认环境检测通过。点“用示例照片试做”可以不消耗额度看一遍完整视频。
3. 拖入同一个人的 1–5 张口罩照。第一张是主图：单人、接近正面、双眼清楚。
4. 选横屏或竖屏，点“一键生成视频”，期间保持页面打开。
5. 点“保存 MP4”。想换某一种表情，用视频下方的“重做”。
6. 从菜单栏退出，会清掉临时文件。

## 额度消耗

- 完整生成一次是 **3 次生图**；单张重做 **1 次**（三张全部重做是 3 次）。示例试做、预览、切换画幅和语言不消耗。
- OpenAI 官方说明：生成一张图消耗的额度约为不带图的普通一轮的 3–5 倍，视画质和尺寸而定。
- Free 账户能否使用，官方页面说法不一，请以官方页面为准：<https://learn.chatgpt.com/docs/pricing>。
- **Plus / Pro 用完套餐内额度后，可能自动使用你已有的积分（credits）**，在意的话请先检查账户设置。

本工具不做无人值守的批量生成、账号轮换或绕过限额。

## 隐私与使用规范

- 点击生成后，**照片会发送至 OpenAI** 处理，适用你自己账号的条款。人脸定位和视频合成在本机完成。
- 本应用调用你安装并登录的 Codex CLI，不读取、不复制、不分享登录凭证，并从本地服务环境里去掉 `OPENAI_API_KEY` / `CODEX_API_KEY`。
- 本地工作文件放在私有临时目录，点“清空”或退出时删除（超过一小时没有打开的页面，服务也会自动退出）。Codex 自己会在 `~/.codex` 里保留生成过的图片。
- **只用本人或已获授权的照片。** 不得用于冒充、骚扰、诈骗、未经同意的换脸或色情内容。使用时需遵守 OpenAI [使用政策](https://openai.com/policies/usage-policies/)。

## 常见问题

**提示图片被拦截。** 图像服务拒绝了这次请求。换一张照片；本工具不会尝试绕过审核。

**让我点瞳孔。** 自动识别失败，从左到右点两个瞳孔即可。

**明明装了 Codex，却提示找不到。** 从访达打开的应用读不到终端的配置。重新运行一次 `scripts/install.sh`，让应用记下工具位置。

**视频边缘很生硬。** 电脑上没有 Chrome 这类浏览器。安装 Chrome 后重新打开应用；Safari 缺少合成视频用到的画布滤镜。

**不安装能跑吗？** 在源码目录运行 `scripts/start.sh`。

**支持 Windows / Linux 吗？** 目前不支持，见 [docs/platforms.md](docs/platforms.md)。

## 工作原理

```mermaid
flowchart LR
  P[你的照片] --> H[Vision 小工具<br/>裁切和定位]
  H --> A[Codex CLI<br/>生成 A]
  A --> C[裁出 A 的脸部特写]
  C --> BC[Codex CLI<br/>生成 B 和 C]
  A & BC --> R[浏览器画布<br/>对齐和动画<br/>960 帧]
  R --> F[FFmpeg<br/>加配乐]
  F --> V[MP4]
```

本地 Node.js 服务只监听 `127.0.0.1`，网址带每次启动随机生成的路径，拒绝其他来源的请求；由原生 Swift 启动器拉起。`src/` 是服务，`web/` 是界面和视频模板，`macos/` 是启动器、人脸定位和图标。

## 已测试范围

在 **macOS 26 / Apple 芯片**上测试过（Node.js 26、FFmpeg 9、Google Chrome）：构建和安装、自动化测试（用假的 Codex）、中英文的横竖屏导出。用真实的 Codex 生图也完整跑通过一次：一张虚构人物的照片，生成三种表情并导出横屏和竖屏，共约 9 分钟。构建目标是 macOS 11 以上，但**其他 macOS 版本、Intel Mac、其他浏览器，以及用真实 Codex 单张重做、使用多张参考照，都还没有验证**。

## 开发

```sh
npm test                 # 不需要任何 npm 包，使用假的 Codex
scripts/build.sh         # 生成 dist/MaskReveal.app
scripts/check-private.sh # 提交前扫描个人信息
```

参见 [CONTRIBUTING.md](CONTRIBUTING.md)。代码和配乐按 [MIT](LICENSE) 开源；图标用 Muse AI 制作；第三方说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
