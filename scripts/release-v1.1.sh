#!/usr/bin/env bash
# FnLog 1.1 探索版发布脚本
set -euo pipefail
cd "$(dirname "$0")/.."
gh auth status
git push origin main
git push origin v1.1
gh release create v1.1 \
  /sdcard/Download/DSH-Go/FnLog-1.1-android-universal.apk \
  /sdcard/Download/DSH-Go/FnLog-1.1.html \
  /sdcard/Download/DSH-Go/FnLog-1.1-Changelog.md \
  --title "FnLog 1.1 — 探索" \
  --notes-file docs/FnLog-1.1-release-notes.md
