# FnLog 1.0 · 正式版 / Stable Release

> 黑白界面、七个模块、四种语言，一套统一的动效语言。  
> Monochrome UI, seven modules, four languages, one motion language.

## 动效语言 / Motion language

- 启动画面：FnLog 波浪 + 1.0 字标，约 1.8 秒，可点击或 Enter/Esc 跳过；减少动效模式下自动移除。  
  Launch splash: FnLog wave + 1.0 mark, ~1.8s, tap/Enter/Esc to skip; removed under reduced motion.
- 页面、子模式、导航切换、Tab 激活、图标弹跳、曲线/模板绘制和滑动下划线统一动效。  
  Unified transitions for pages, sub-modes, navigation, tabs, icons, curves/templates and the sliding underline.
- 全部尊重 `prefers-reduced-motion`。  
  Everything respects `prefers-reduced-motion`.

## 轻触反馈 / Haptic feedback

- 计算器键盘按下时使用 Android 原生 `KEYBOARD_TAP`，跟随系统触摸反馈；浏览器回退 `navigator.vibrate(8)`。  
  Calculator keys use Android `KEYBOARD_TAP`, following system touch feedback; browser falls back to `navigator.vibrate(8)`.

## 英文顶栏 / English topbar

- 顶栏 `Calculate / Functions` 缩短为 `Calc / Funcs`；两侧圆按钮固定 44px，320 宽度下不再被挤扁。  
  Topbar `Calculate / Functions` shortened to `Calc / Funcs`; 44px circle buttons no longer squash at 320px.

## 4.1 的全部内容 / Everything from 4.1

- 七个模块黑白新 UI、历史记录面板、平板适配、浅色主题修复、四语言布局与对比度修复。  
  Seven-module monochrome UI, history sheet, tablet pass, light-theme fixes, four-language layout and contrast fixes.

## 打包与升级 / Build & upgrade

- versionCode 26 / versionName 1.0；MathLab 签名；v1/v2/v3 验证通过。  
  MathLab-signed; v1/v2/v3 verified.
- 标准链：javac + D8 9.6.3 + aapt + zipalign + apksigner；DEX 035，minSdk 23。  
  Standard pipeline; DEX 035, minSdk 23.
- 可覆盖 4.1 / MathLab 1.0 测试包；FnLog Fix 测试签名包需先导出备份并卸载。  
  Upgrades 4.1 / MathLab 1.0 test builds; FnLog Fix test-signed builds need backup + uninstall.

## 已知 / Known

- 原生后台计时与 vivo 原子岛仍未包含在本版。  
  Native background timer and vivo Atomic Island are not included yet.
- 图内动态读屏标签在英文下仍是中文；后续无障碍补齐。  
  Dynamic graph aria labels remain Chinese in English; accessibility follow-up.

## 验证 / Validation

- 4.1 的四语言布局与对比度验收通过；本版回归、冒烟测试通过。  
  Four-language layout and contrast acceptance passed on 4.1; regression and smoke tests pass on this build.

**APK** versionCode 26 / 1.0 · SHA-256 `73ea03e8c774837804bfa53595f7f973f9ba254db5ead42de29dfb727e6cae3c`  
**HTML** SHA-256 `3ff97cc909cc87694321f08e9000a04797405eb1e20da0ab47e18f12ef9ff41d`
