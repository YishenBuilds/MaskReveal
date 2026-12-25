**English** | [简体中文](README.zh-CN.md)

<img src="docs/logo.png" width="96" alt="MaskReveal logo">

# MaskReveal (口罩背后)

**One masked photo, three AI guesses, one video.**

A small macOS app: give it a photo of yourself wearing a face mask, it asks your own
[Codex CLI](https://github.com/openai/codex) to imagine three expressions under the
mask, then composes a 32-second video on your computer.

> Independent open-source project. Not an OpenAI product, not affiliated with or
> endorsed by OpenAI. The results are AI simulations, not anyone's real face.

## Demo

![From the reveal to the three choices](docs/demo-en.gif)

![A soft smile, B no smile, C closed smile](docs/abc-en.jpg)

Full 32-second example with sound: [English captions](docs/demo-en.mp4),
[Chinese captions, wide](assets/example/wide.mp4),
[Chinese captions, tall](assets/example/tall.mp4).

![The workspace with the example](docs/screenshot-en.png)

*The person in the demo is fictional and her photo was generated with GPT image
generation. The three expression images in the demo were generated with Google Flow
to show what the composed video looks like; they are not results produced by this app
through Codex.*

## Highlights

- Three expressions: **A** soft smile, **B** no smile, **C** closed smile (eyes, cheeks and lips move together)
- 32-second MP4 with soundtrack, wide 1920×1080 or tall 1080×1920; switching format needs no new images
- Redo any single expression; the old image is kept if the new one fails
- Retry creates only what is missing; reloading the page resumes the last task
- 1–5 reference photos; click the pupils by hand if detection fails
- Interface and video captions in English or Chinese
- No API key, no project server, no extra paid service

## Install

You need a Mac, a ChatGPT account that can use image generation in Codex, and about
2 GB of free disk space. No programming is needed; you will paste a few lines into
**Terminal** (press `⌘ Space`, type `Terminal`, press Return).

1. Apple's Command Line Tools (a dialog opens; choose Install):
   ```sh
   xcode-select --install
   ```
2. Homebrew, if you do not have it: follow the single command on <https://brew.sh>,
   including the "Next steps" it prints at the end.
3. Download and install MaskReveal:
   ```sh
   git clone https://github.com/YishenBuilds/MaskReveal.git
   cd MaskReveal
   scripts/install.sh
   ```
   The script checks your Mac, asks before installing Node.js, FFmpeg or Codex CLI
   with Homebrew, builds the app and copies it to `~/Applications` (change with
   `--dest FOLDER`). It does not use `sudo` or edit your shell settings. Running it
   again updates the app.
4. Sign in to Codex with your own account, if you have not:
   ```sh
   codex login
   ```

To update later: `cd MaskReveal && git pull && scripts/install.sh`.

### If macOS blocks something

The app is built on your own Mac and signed only locally; it is **not notarized by
Apple**. If you downloaded a ZIP instead of using `git clone`, macOS may refuse to
open `Install.command` by double-click. Run `bash scripts/install.sh` in Terminal
instead, or allow the file under System Settings → Privacy & Security → Open Anyway.
Do not turn off system security features.

## Use

1. Open **MaskReveal** from `~/Applications`. A menu bar item appears and the
   workspace opens in Google Chrome, Microsoft Edge, Brave or Chromium, whichever is
   found first. With none of them installed it opens in your default browser; install
   Chrome, because Safari loses the soft edges in the video.
2. Check the setup panel says the computer is ready. **Try the example photo** shows the
   whole video without using any allowance.
3. Drop in 1–5 masked photos of one person. The first is the main photo: one face,
   nearly frontal, both eyes clearly visible.
4. Pick wide or tall and click **Generate video**. Keep the page open.
5. Click **Save MP4**. To replace one expression, use **Redo** under the video.
6. Quit from the menu bar item; this removes the temporary files.

## Allowance and cost

- A full set is **3 image generations**. Each redo is **1** (redo all three is 3).
  The example, previews, format and language switching use none.
- According to OpenAI, image generation uses the Codex allowance about 3–5 times
  faster than a similar turn without images, depending on quality and size.
- Official pages differ on whether the Free plan can use it; check the current
  [pricing page](https://learn.chatgpt.com/docs/pricing).
- **On Plus / Pro, once the included limit is used up, credits you already have may
  be used automatically.** Check your settings if that matters to you.

MaskReveal does not run unattended batches, rotate accounts or work around limits.

## Privacy and acceptable use

- When you click Generate, **your photos are sent to OpenAI** for processing, under
  the terms of your own account. Face landmarks and video composition happen on your Mac.
- MaskReveal calls the Codex CLI you installed and signed in to. It never reads,
  copies or shares your credentials, and removes `OPENAI_API_KEY` / `CODEX_API_KEY`
  from the service environment.
- Local working files live in a private temporary folder and are removed by
  **Clear** or on quit (the service also quits after an hour without a page open).
  Codex keeps its own copy of generated images under `~/.codex`.
- **Only use photos of yourself, or of people who have given you permission.** Do not
  use this to impersonate, harass or defraud anyone, for non-consensual face
  replacement, or for sexual content. You are responsible for following OpenAI's
  [usage policies](https://openai.com/policies/usage-policies/).

## FAQ

**It says the image was blocked.** The image service refused that request. Try a
different photo; MaskReveal does not try to get around moderation.

**It asks me to click the pupils.** Automatic detection failed. Click the two pupils,
left one first.

**"Codex CLI was not found" although it is installed.** Apps opened from Finder do not
see your Terminal's settings. Run `scripts/install.sh` again so the app records where
the tools are.

**The video edges look hard.** You have no Chromium-based browser installed. Install
Chrome and reopen the app; Safari lacks the canvas filters the video composer uses.

**Can I run it without installing?** `scripts/start.sh` runs from the source folder.

**Windows or Linux?** Not supported. See [docs/platforms.md](docs/platforms.md).

## How it works

```mermaid
flowchart LR
  P[Your photos] --> H[Vision helper<br/>crop and landmarks]
  H --> A[Codex CLI<br/>image A]
  A --> C[head crop of A]
  C --> BC[Codex CLI<br/>images B and C]
  A & BC --> R[Browser canvas<br/>align and animate<br/>960 frames]
  R --> F[FFmpeg<br/>+ soundtrack]
  F --> V[MP4]
```

A small Node.js service listens on `127.0.0.1` only, behind a random per-launch path,
and refuses other origins. A native Swift launcher starts it. Code: `src/` (service),
`web/` (interface and video templates), `macos/` (launcher, Vision helper, icon).

## What has been tested

Tested on **macOS 26, Apple silicon**, with Node.js 26, FFmpeg 9 and Google Chrome:
build and install, the automated tests (with a stand-in for Codex), and wide and tall
export in both languages. One full run with real Codex image generation also passed: a
single photo of a fictional person, three expressions, wide and tall export, about nine
minutes in total. The build targets macOS 11+, but **other macOS versions, Intel Macs,
other browsers, and redoing one image or using several reference photos with real Codex
generation are not yet verified.**

## Development

```sh
npm test                 # no npm packages needed; uses a fake Codex
scripts/build.sh         # dist/MaskReveal.app
scripts/check-private.sh # scan for personal data before committing
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Code and soundtrack are
[MIT licensed](LICENSE); the icon was made with Muse AI; see [third-party notices](THIRD_PARTY_NOTICES.md).
