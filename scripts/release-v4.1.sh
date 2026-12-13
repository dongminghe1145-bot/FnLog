#!/usr/bin/env bash
# 明早登录 GitHub 后执行：bash scripts/release-v4.1.sh
set -euo pipefail
cd "$(dirname "$0")/.."
gh auth status
git push origin main
git push origin v4.1
gh release create v4.1 \
  android/output/FnLog-Beta-4.1-android-universal.apk \
  /sdcard/Download/DSH-Go/FnLog-Beta-4.1.html \
  /sdcard/Download/DSH-Go/FnLog-Beta-4.1-Changelog-Bilingual.md \
  --title "FnLog Beta 4.1" \
  --notes-file docs/Beta-4.1-release-notes-bilingual.md
