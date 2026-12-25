# Other platforms

**Windows and Linux are not supported and have not been tried.**

| Part | macOS dependency | What a port would need |
| --- | --- | --- |
| Face and pupil detection (`macos/Portrait.swift`) | Apple Vision, ImageIO | another landmark detector with the same JSON output |
| Launcher (`macos/Launcher.swift`) | AppKit menu bar app | a tray app or a plain start script |
| Opening the browser (`src/server.mjs`) | `/usr/bin/open` | the platform's opener |
| Video captions and interface | system fonts (Songti SC, PingFang SC, Georgia) | substitute fonts, then re-check layout |
| Build and install scripts | swiftc, codesign, iconutil | replacements |

The Node.js service, the canvas animation, FFmpeg export and the Codex CLI call are
largely portable, but none of them has been run elsewhere.
