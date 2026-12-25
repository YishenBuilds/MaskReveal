# Contributing

Issues and pull requests are welcome, in English or Chinese.

- Run `npm test` and `scripts/check-private.sh` before opening a pull request. Tests
  use a fake Codex and never spend your allowance.
- Environment variables used by tests and development, not by normal use:
  `MASKREVEAL_TIMEOUT_MS` (image generation timeout, default 900000),
  `MASKREVEAL_EXAMPLE` (folder with the bundled example) and
  `MASKREVEAL_PORTRAIT` (path of the photo helper; `scripts/start.sh` sets it too).
- Interface or video layout changes: run
  `PLAYWRIGHT_PATH=<playwright-core> node test/browser.mjs` and check the screenshots
  and frame sheets in `test-output/`, in both languages and both formats.
- No new npm dependencies or paid services without discussing it first.
- Never commit photos of people, videos, logs, paths or account details.
- Changes that add batch or unattended generation, account rotation, limit or
  moderation workarounds, or ways to target people without consent will be declined.
