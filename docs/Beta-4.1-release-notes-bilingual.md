# FnLog Beta 4.1 · 更新日志 / Release Notes

> 黑白新界面全面落地，七个模块一套语言。  
> The monochrome UI now covers all seven modules.

## 4.1 新内容 / What's new

### 其余六页新 UI / Six more pages, one design

- 图像、换算、手写、方程、计时、统计统一为大标题、无卡片框、药丸控件。  
  Graph, Convert, Handwriting, Equations, Timer and Statistics now share the same large-type, frameless, pill-control language.
- 切页自动回到顶部，不再继承上一页滚动位置。  
  Switching modules resets scroll to the top.
- 深色 / 浅色、手机 / 平板同步适配。  
  Dark and light themes, phone and tablet.

### 历史记录面板 / History sheet

- 手机上历史不再藏在键盘下方，点历史按钮从底部拉起。  
  On phones, history no longer sits under the keypad; tap the history button to open a bottom sheet.
- 支持遮罩、拖动条、完成、Esc 关闭；搜索、仅收藏、置顶/收藏照旧。  
  Backdrop, grabber, Done and Esc; search, favourites-only, pin and favourite still work.

### 平板 / Tablet

- 保留顶部标签栏，六个页面去掉旧卡片。  
  The top tab bar stays, while the six pages drop the old cards.
- 计算器保留左右分栏，按键改为圆形。  
  The calculator keeps its two-column layout, with circular keys.

### 验收修复 / Acceptance fixes

- 浅色图像画布改为白底黑线；浅色平板计算器圆键改为浅灰底黑字。  
  Light theme now uses a white graph canvas with black curves, and light tablet calculator keys.
- 函数弹窗收窄居中，左右各 16px；函数键与数字键统一 5 列对齐；选项卡自动换行。  
  The function dialog is narrower and centred, with 5-column alignment and wrapping tabs.
- 320 小屏秒表与计时标签不再溢出；函数弹窗可滚到最后一排按键。  
  No more stopwatch/timer overflow at 320px; the function dialog scrolls to the last key row.
- 英文界面可见中文已清理：币种名、一元二次求根说明。  
  English UI no longer shows Chinese currency names or the quadratic-formula note.
- 小字对比度提升：深色最低 5.87:1，浅色最低 4.61:1（WCAG AA）。  
  Small-text contrast now passes WCAG AA: 5.87:1 min in dark, 4.61:1 in light.

## 4.0 基线 / 4.0 baseline

- 黑白新计算器、4 × 6 圆键、函数键就地展开。  
  New monochrome calculator, 4 × 6 round keys, in-place scientific keys.
- FnLog 新品牌、波形 Logo、新启动图标，旧启动浮层删除。  
  FnLog brand, wave logo, new launcher icons, old splash removed.
- Muse 的 53 项内核修复。  
  Muse's 53 core fixes.
- 原生 saveFile 导出、状态栏/导航栏主题同步。  
  Native saveFile export and system-bar theme sync.

## 验证 / Validation

- 四语言 × 390 / 320 / 1024 × 全部 11 个页面状态：布局失败 0。  
  Four languages × 390 / 320 / 1024 × all 11 page states: 0 layout failures.
- 回归、冒烟、手写评估通过。  
  Regression, smoke and handwriting tests pass.
- 手写：880 样本，Top-1 94.9%，Top-3 100%。  
  Handwriting: 880 samples, 94.9% top-1, 100% top-3.

## 已知 / Known

- 图内动态读屏标签在英文下仍为中文，留到 1.0 无障碍。  
  Dynamic graph canvas aria labels remain Chinese in English; deferred to 1.0 accessibility.
- 320 函数弹窗需要滚动；按键可滚到动作栏上方。  
  The 320px function dialog scrolls; keys can scroll above the action bar.
- 官网正式站仍是旧版，新 Demo 已到 4.1。  
  The official site is still on the old build; the new demo is 4.1.
- 原生后台计时与 vivo 原子岛推迟到 1.0。  
  Native background timer and vivo Atomic Island are deferred to 1.0.

## 安装 / Install

- 包名 / Package: `com.mathlab.functionworkshop`
- versionCode 16 / versionName Beta 4.1
- 与 Beta 3.2 同签名，可直接覆盖安装。  
  Same signing key as Beta 3.2; direct upgrade.

## 校验 / Checksums

- APK SHA-256: `c37eb815aed4bfcd367ecc52264ffe0fa51a9c5b205f1854d6d2c85bf9594317`
- HTML SHA-256: `6adfe60e000d20b360c726b23bc18cab0975667ef4990082be7f7d08d33a4e7c`
