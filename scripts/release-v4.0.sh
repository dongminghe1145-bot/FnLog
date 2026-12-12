#!/usr/bin/env bash
# 明早登录 GitHub 后执行：bash scripts/release-v4.0.sh
set -euo pipefail
cd "$(dirname "$0")/.."
gh auth status
git push origin main
git push origin v4.0
gh release create v4.0 \
  android/output/FnLog-Beta-4.0-android-universal.apk \
  /sdcard/Download/DSH-Go/FnLog-Beta-4.0.html \
  /sdcard/Download/DSH-Go/FnLog-Beta-4.0-Changelog.md \
  --title "FnLog Beta 4.0" \
  --notes-file docs/Beta-4.0-release-notes.md
