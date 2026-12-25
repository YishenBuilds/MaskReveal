# Third-party notices

MaskReveal's own code and soundtrack are released under the MIT License.
The icon was made for this project with Muse AI.
The repository bundles no third-party code, fonts, samples or models.

## Required software (installed by you, not distributed with this repository)

| Software | Role | License |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | local service | MIT (plus bundled components) |
| [FFmpeg](https://ffmpeg.org) with libx264 | cropping and video export | LGPL/GPL, depending on the build |
| [Codex CLI](https://github.com/openai/codex) | image generation with your own account | Apache-2.0 |
| [playwright-core](https://github.com/microsoft/playwright) (optional, developers only) | browser test, sample maker | Apache-2.0 |
| Python 3 with NumPy (optional, developers only) | rebuilding the soundtrack | PSF / BSD |
| macOS frameworks (Vision, AppKit, ImageIO) and Apple Command Line Tools | face landmarks, launcher, build | Apple's licenses |

## Fonts

No font files are included. The interface and the video captions use whatever the
computer provides:

- Interface (CSS): `-apple-system`, `BlinkMacSystemFont`, `PingFang SC`, `Menlo`, generic `sans-serif`.
- Chinese captions: `Songti SC`, `STSong`, `PingFang SC`, `Hiragino Sans GB`, `Menlo`, generic `serif` / `monospace`.
- English captions: `Georgia`, `Helvetica Neue`, `Helvetica`, `Menlo`, generic `serif` / `sans-serif` / `monospace`.

Text rendered into your videos uses these system fonts under the terms of your
operating system.

## Soundtrack

`assets/soundtrack.wav` is original, synthesised by `tools/audio.py` and `tools/music.py`.

## Demo media

`assets/example/` and the demo pictures and videos in `docs/` show a fictional
person. Her photo was generated with GPT image generation from a text description;
the three expression images were generated with Google Flow. They show what the
composed video looks like and are not results produced by this app through Codex.
They are AI-generated; reuse is also subject to the terms of those services.

演示人物是虚构的，照片由 GPT 图像生成；演示里的三张表情图由 Google Flow 生成，用来展示合成效果，不是本应用经 Codex 生成的结果。

## Services and trademarks

Image generation is performed by OpenAI's service through your own Codex CLI
sign-in and is subject to OpenAI's terms. Product names belong to their owners.
This is an independent project, not affiliated with or endorsed by OpenAI.
