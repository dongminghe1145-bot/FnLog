#!/usr/bin/env bash
# FnLog 1.0 正式版发布脚本
set -euo pipefail
cd "$(dirname "$0")/.."
gh auth status
git push origin main
git push origin v1.0
gh release create v1.0 \
  /sdcard/Download/DSH-Go/FnLog-1.0-android-universal.apk \
  /sdcard/Download/DSH-Go/FnLog-1.0.html \
  /sdcard/Download/DSH-Go/FnLog-1.0-Changelog-Bilingual.md \
  --title "FnLog 1.0 · 正式版 / Stable Release" \
  --notes-file docs/FnLog-1.0-release-notes-bilingual.md
